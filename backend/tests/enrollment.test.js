const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../app');
const User = require('../models/User');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const { signAccessToken } = require('../middleware/auth');

const app = createApp();

async function setupEnrollmentFixture() {
  const passwordHash = await bcrypt.hash('Pass@123', 4);
  const instructor = await User.create({
    name: 'Instructor A',
    email: 'inst-a@example.com',
    passwordHash,
    role: 'instructor'
  });
  const student = await User.create({
    name: 'Student A',
    email: 'stud-a@example.com',
    passwordHash,
    role: 'student'
  });

  const course = await Course.create({
    title: 'Node.js API Mastery',
    description: 'Deep dive into REST APIs with Express.',
    category: 'Web Development',
    price: 999,
    instructorId: instructor._id,
    isPublished: true
  });

  const lessons = await Lesson.insertMany([
    { courseId: course._id, title: 'Lesson 1', contentType: 'video', duration: 10, order: 1 },
    { courseId: course._id, title: 'Lesson 2', contentType: 'article', duration: 15, order: 2 }
  ]);

  return {
    studentToken: signAccessToken(student),
    course,
    lessons
  };
}

describe('Enrollment & Progress API (/api/enrollments)', () => {
  it('enrolls a student, blocks duplicates, lists enrollments, and tracks progress', async () => {
    const { studentToken, course, lessons } = await setupEnrollmentFixture();

    const enrollRes = await request(app)
      .post(`/api/enrollments/${course._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enrollRes.status).toBe(201);
    expect(enrollRes.body.enrollment.progressPercent).toBe(0);

    const dupRes = await request(app)
      .post(`/api/enrollments/${course._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dupRes.status).toBe(409);

    const myRes = await request(app)
      .get('/api/enrollments/my')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(myRes.status).toBe(200);
    expect(myRes.body.items).toHaveLength(1);
    expect(myRes.body.items[0].totalLessons).toBe(2);

    const complete1 = await request(app)
      .patch(`/api/enrollments/${course._id}/lessons/${lessons[0]._id}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(complete1.status).toBe(200);
    expect(complete1.body.enrollment.progressPercent).toBe(50);

    const complete2 = await request(app)
      .patch(`/api/enrollments/${course._id}/lessons/${lessons[1]._id}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(complete2.status).toBe(200);
    expect(complete2.body.enrollment.progressPercent).toBe(100);
  });
});
