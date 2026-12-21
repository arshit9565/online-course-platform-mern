const request = require('supertest');
const { createApp } = require('../app');

const app = createApp();

describe('Auth API (/api/auth)', () => {
  it('registers a new student and returns a JWT without exposing passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Arshit Verma',
        email: 'arshit@example.com',
        password: 'Password@123',
        role: 'student'
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('arshit@example.com');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'dup@example.com',
      password: 'Password@123'
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'dup@example.com',
      password: 'Password@123'
    });

    expect(res.status).toBe(409);
  });

  it('logs in with valid credentials and protects /me route', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      password: 'Password@123',
      role: 'instructor'
    });

    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password@123'
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('instructor');
  });

  it('rejects login with incorrect password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Safe User',
      email: 'safe@example.com',
      password: 'Password@123'
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'safe@example.com',
      password: 'WrongPassword'
    });

    expect(res.status).toBe(401);
  });
});
