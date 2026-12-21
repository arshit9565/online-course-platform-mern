const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../app');
const User = require('../models/User');
const { signAccessToken } = require('../middleware/auth');

const app = createApp();

describe('Instructor Dashboard API (/api/instructor)', () => {
  async function createUsers() {
    const passwordHash = await bcrypt.hash('Pass@123', 4);
    const instructor1 = await User.create({
      name: 'Instructor One',
      email: 'inst1@example.com',
      passwordHash,
      role: 'instructor'
    });
    const instructor2 = await User.create({
      name: 'Instructor Two',
      email: 'inst2@example.com',
      passwordHash,
      role: 'instructor'
    });
    const student = await User.create({
      name: 'Student One',
      email: 'student1@example.com',
      passwordHash,
      role: 'student'
    });
    return {
      inst1Token: signAccessToken(instructor1),
      inst2Token: signAccessToken(instructor2),
      studentToken: signAccessToken(student)
    };
  }

  it('denies access to students with 403 Forbidden', async () => {
    const { studentToken } = await createUsers();
    const res = await request(app)
      .post('/api/instructor/courses')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Hack', description: 'Nope', category: 'Test' });

    expect(res.status).toBe(403);
  });

  it('allows instructor CRUD on own courses, lesson management, and blocks cross-instructor edits', async () => {
    const { inst1Token, inst2Token, studentToken } = await createUsers();

    // Create course
    const createRes = await request(app)
      .post('/api/instructor/courses')
      .set('Authorization', `Bearer ${inst1Token}`)
      .send({
        title: 'Cloud Architecture 101',
        description: 'AWS, Docker, and scalable microservices.',
        category: 'DevOps',
        price: 1599,
        isPublished: true
      });
    expect(createRes.status).toBe(201);
    const courseId = createRes.body.course._id;

    // Cross-instructor update rejected
    const forbiddenUpdate = await request(app)
      .put(`/api/instructor/courses/${courseId}`)
      .set('Authorization', `Bearer ${inst2Token}`)
      .send({ title: 'Hijacked Title' });
    expect(forbiddenUpdate.status).toBe(403);

    // Owner updates course
    const updateRes = await request(app)
      .put(`/api/instructor/courses/${courseId}`)
      .set('Authorization', `Bearer ${inst1Token}`)
      .send({ price: 1299 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.course.price).toBe(1299);

    // Add lesson
    const lessonRes = await request(app)
      .post(`/api/instructor/courses/${courseId}/lessons`)
      .set('Authorization', `Bearer ${inst1Token}`)
      .send({
        title: 'Intro to Containers',
        contentType: 'video',
        mediaUrl: 'https://example.com/containers.mp4',
        duration: 18
      });
    expect(lessonRes.status).toBe(201);
    const lessonId = lessonRes.body.lesson._id;

    // Student enrolls so enrollmentCount = 1
    await request(app)
      .post(`/api/enrollments/${courseId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    // Instructor dashboard stats
    const dashRes = await request(app)
      .get('/api/instructor/courses')
      .set('Authorization', `Bearer ${inst1Token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.items).toHaveLength(1);
    expect(dashRes.body.items[0].enrollmentCount).toBe(1);
    expect(dashRes.body.items[0].lessonCount).toBe(1);
    expect(dashRes.body.summary.totalEnrollments).toBe(1);

    // Delete lesson & delete course
    const delLesson = await request(app)
      .delete(`/api/instructor/courses/${courseId}/lessons/${lessonId}`)
      .set('Authorization', `Bearer ${inst1Token}`);
    expect(delLesson.status).toBe(200);

    const delCourse = await request(app)
      .delete(`/api/instructor/courses/${courseId}`)
      .set('Authorization', `Bearer ${inst1Token}`);
    expect(delCourse.status).toBe(200);
  });
});
