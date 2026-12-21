require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Course = require('./models/Course');
const Lesson = require('./models/Lesson');
const Enrollment = require('./models/Enrollment');

async function seed() {
  await connectDB();
  console.log('Seeding Online Course Platform database...');

  await Promise.all([
    Enrollment.deleteMany({}),
    Lesson.deleteMany({}),
    Course.deleteMany({}),
    User.deleteMany({})
  ]);

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
  const [instructorHash, studentHash] = await Promise.all([
    bcrypt.hash('Instructor@123', saltRounds),
    bcrypt.hash('Student@123', saltRounds)
  ]);

  const [instructor, secondInstructor, student] = await User.insertMany([
    {
      name: 'Dr. Ananya Sharma',
      email: 'instructor@coursemaster.edu',
      passwordHash: instructorHash,
      role: 'instructor'
    },
    {
      name: 'Prof. Rohan Mehta',
      email: 'rohan@coursemaster.edu',
      passwordHash: instructorHash,
      role: 'instructor'
    },
    {
      name: 'Arshit Verma',
      email: 'student@coursemaster.edu',
      passwordHash: studentHash,
      role: 'student'
    }
  ]);

  const coursesData = [
    {
      title: 'Full-Stack MERN Engineering',
      description:
        'Build production-grade web applications with MongoDB, Express, React, and Node.js including JWT auth, Docker, and CI/CD pipelines.',
      category: 'Web Development',
      price: 1999,
      thumbnailUrl: 'https://placehold.co/800x450/0f172a/38bdf8?text=MERN+Full-Stack',
      tags: ['mern', 'react', 'nodejs', 'mongodb'],
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Applied Machine Learning with Python',
      description:
        'Master supervised and unsupervised learning, feature engineering, evaluation metrics, and scikit-learn deployment workflows.',
      category: 'AI & ML',
      price: 2499,
      thumbnailUrl: 'https://placehold.co/800x450/1e1b4b/a78bfa?text=Machine+Learning',
      tags: ['ml', 'python', 'scikit-learn'],
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Deep Learning & Neural Networks',
      description:
        'Design CNNs, RNNs, and Transformer architectures from first principles with hands-on PyTorch training pipelines.',
      category: 'AI & ML',
      price: 2999,
      thumbnailUrl: 'https://placehold.co/800x450/172554/60a5fa?text=Deep+Learning',
      tags: ['deep-learning', 'pytorch', 'transformers'],
      instructorId: secondInstructor._id,
      isPublished: true
    },
    {
      title: 'MongoDB Schema Design & Performance',
      description:
        'Learn embedding vs. referencing patterns, indexing strategies, aggregation pipelines, and scaling read-heavy workloads.',
      category: 'Databases',
      price: 1499,
      thumbnailUrl: 'https://placehold.co/800x450/064e3b/34d399?text=MongoDB+Mastery',
      tags: ['mongodb', 'indexing', 'aggregation'],
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'Docker, CI/CD & Cloud Deployment',
      description:
        'Containerize Node and React services, write multi-stage Dockerfiles, automate GitHub Actions workflows, and deploy to Render & Vercel.',
      category: 'DevOps',
      price: 1799,
      thumbnailUrl: 'https://placehold.co/800x450/1e293b/f59e0b?text=Docker+%26+CI%2FCD',
      tags: ['docker', 'github-actions', 'devops'],
      instructorId: secondInstructor._id,
      isPublished: true
    },
    {
      title: 'System Design for Scalable APIs',
      description:
        'Analyze caching with Redis, load balancing, horizontal scaling, CDN delivery, and rate limiting for high-traffic REST APIs.',
      category: 'Architecture',
      price: 2199,
      thumbnailUrl: 'https://placehold.co/800x450/3f1d2e/fb7185?text=System+Design',
      tags: ['architecture', 'redis', 'scaling'],
      instructorId: secondInstructor._id,
      isPublished: true
    },
    {
      title: 'React Patterns & Modern State',
      description:
        'Write maintainable React 18 applications using hooks, context providers, error boundaries, and Vite build optimization.',
      category: 'Web Development',
      price: 1299,
      thumbnailUrl: 'https://placehold.co/800x450/083344/22d3ee?text=React+Patterns',
      tags: ['react', 'vite', 'hooks'],
      instructorId: instructor._id,
      isPublished: true
    },
    {
      title: 'REST API Security & JWT Auth',
      description:
        'Protect APIs using bcrypt password hashing, JWT verification, role-based access control, Helmet headers, and rate limiting.',
      category: 'Web Development',
      price: 0,
      thumbnailUrl: 'https://placehold.co/800x450/111827/4ade80?text=API+Security',
      tags: ['security', 'jwt', 'rbac'],
      instructorId: instructor._id,
      isPublished: true
    }
  ];

  const courses = await Course.insertMany(coursesData);

  const lessonsToInsert = [];
  for (const course of courses) {
    lessonsToInsert.push(
      {
        courseId: course._id,
        title: `Introduction to ${course.title}`,
        contentType: 'video',
        mediaUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        body: `Welcome to ${course.title}. In this lesson we review learning objectives, prerequisites, and the capstone architecture.`,
        duration: 12,
        order: 1
      },
      {
        courseId: course._id,
        title: 'Core Concepts & Reference Architecture',
        contentType: 'article',
        mediaUrl: '',
        body: `This reading guide breaks down the foundational terminology, data flow, and production trade-offs behind ${course.category}. Take notes on how components communicate over stateless APIs and how persistent data is modeled.`,
        duration: 18,
        order: 2
      },
      {
        courseId: course._id,
        title: 'Hands-On Implementation Walkthrough',
        contentType: 'video',
        mediaUrl: 'https://www.w3schools.com/html/movie.mp4',
        body: 'Step-by-step live coding walkthrough with testing checkpoints and performance notes.',
        duration: 24,
        order: 3
      },
      {
        courseId: course._id,
        title: 'Module Knowledge Check Quiz',
        contentType: 'quiz',
        mediaUrl: '',
        body: `Select the best architectural choice related to ${course.title}.`,
        quizOptions: [
          { label: 'Model bounded data inside parent documents and reference unbounded collections', isCorrect: true },
          { label: 'Store all videos directly inside MongoDB documents as base64 strings', isCorrect: false },
          { label: 'Return plaintext passwords to the client for faster login', isCorrect: false },
          { label: 'Disable database indexes to save memory on every query', isCorrect: false }
        ],
        duration: 10,
        order: 4
      }
    );
  }

  const createdLessons = await Lesson.insertMany(lessonsToInsert);
  const firstCourse = courses[0];
  const firstCourseLessons = createdLessons.filter(
    (l) => l.courseId.toString() === firstCourse._id.toString()
  );

  await Enrollment.create({
    studentId: student._id,
    courseId: firstCourse._id,
    enrolledAt: new Date(),
    completedLessonIds: [firstCourseLessons[0]._id],
    progressPercent: Math.round((1 / firstCourseLessons.length) * 100)
  });

  console.log(`Seeded ${await User.countDocuments()} users, ${courses.length} courses, ${createdLessons.length} lessons.`);
  console.log('Demo Accounts:');
  console.log('  Instructor: instructor@coursemaster.edu / Instructor@123');
  console.log('  Student:    student@coursemaster.edu / Student@123');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
