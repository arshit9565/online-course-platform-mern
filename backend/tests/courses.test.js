const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../app');
const User = require('../models/User');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');

const app = createApp();

async function seedCatalog() {
  const passwordHash = await bcrypt.hash('Pass@123', 4);
  const instructor = await User.create({
    name: 'Prof. Sharma',
    email: 'prof@example.com',
    passwordHash,
    role: 'instructor'
  });

  const courses = await Course.insertMany([
    {
      title: 'MERN Stack Bootcamp',
      description: 'Learn MongoDB, Express, React, and Node.js end to end.',
      category: 'Web Development',
      price: 1999,
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Machine Learning Basics',
      description: 'Supervised learning, regression, and classification models.',
      category: 'AI & ML',
      price: 2499,
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Docker Fundamentals',
      description: 'Containers, Dockerfiles, and Compose orchestration.',
      category: 'DevOps',
      price: 1499,
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Unpublished Draft Course',
      description: 'Should not appear in public catalog listings.',
      category: 'Web Development',
      price: 0,
      instructorId: instructor._id,
      isPublished: false
    }
  ]);

  await Lesson.create({
    courseId: courses[0]._id,
    title: 'Welcome Lesson',
    contentType: 'video',
    mediaUrl: 'https://example.com/video.mp4',
    duration: 15,
    order: 1
  });

  return { instructor, courses };
}

describe('Course Catalog API (/api/courses)', () => {
  it('lists only published courses with pagination metadata', async () => {
    await seedCatalog();

    const page1 = await request(app).get('/api/courses?page=1&limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.pagination).toMatchObject({
      page: 1,
      limit: 2,
      totalCount: 3,
      totalPages: 2,
      hasNextPage: true,
      hasPrevPage: false
    });

    const page2 = await request(app).get('/api/courses?page=2&limit=2');
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.pagination.hasNextPage).toBe(false);
    expect(page2.body.pagination.hasPrevPage).toBe(true);
  });

  it('filters courses by search query and category', async () => {
    await seedCatalog();

    const searchRes = await request(app).get('/api/courses?search=MongoDB');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.items).toHaveLength(1);
    expect(searchRes.body.items[0].title).toBe('MERN Stack Bootcamp');

    const catRes = await request(app).get('/api/courses?category=AI%20%26%20ML');
    expect(catRes.status).toBe(200);
    expect(catRes.body.items).toHaveLength(1);
    expect(catRes.body.items[0].title).toBe('Machine Learning Basics');
  });

  it('returns course details with ordered lessons and hides drafts from public', async () => {
    const { courses } = await seedCatalog();

    const pubRes = await request(app).get(`/api/courses/${courses[0]._id}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.lessons).toHaveLength(1);
    expect(pubRes.body.course.instructorId.name).toBe('Prof. Sharma');

    const draftRes = await request(app).get(`/api/courses/${courses[3]._id}`);
    expect(draftRes.status).toBe(404);
  });
});
