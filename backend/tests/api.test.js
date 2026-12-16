const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Question = require('../models/Question');
const Test = require('../models/Test');
const Attempt = require('../models/Attempt');

jest.setTimeout(60000);

let studentToken, instructorToken, adminToken;
let studentUser, instructorUser, adminUser;
let testQuestion, publishedTest;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.MONGO_URI = 'memory';
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    Question.deleteMany({}),
    Test.deleteMany({}),
    Attempt.deleteMany({}),
  ]);

  // Register users
  const studentRes = await request(app).post('/api/auth/register').send({
    name: 'Test Student',
    email: 'student.test@example.com',
    password: 'Password@123',
    role: 'student',
  });
  studentToken = studentRes.body.token;
  studentUser = studentRes.body.user;

  const instructorRes = await request(app).post('/api/auth/register').send({
    name: 'Test Instructor',
    email: 'instructor.test@example.com',
    password: 'Password@123',
    role: 'instructor',
  });
  instructorToken = instructorRes.body.token;
  instructorUser = instructorRes.body.user;

  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Test Admin',
    email: 'admin.test@example.com',
    password: 'Password@123',
    role: 'admin',
  });
  adminToken = adminRes.body.token;
  adminUser = adminRes.body.user;
});

afterAll(async () => {
  await disconnectDB();
});

describe('1. Authentication & Role-Based Access Controls', () => {
  it('should authenticate user and return token on valid login', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'student.test@example.com',
      password: 'Password@123',
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('student.test@example.com');
  });

  it('should reject login with wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'student.test@example.com',
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should allow student to fetch their current profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Test Student');
  });

  it('should restrict instructor routes from students (403 Forbidden)', async () => {
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ topic: 'Math' });
    expect(res.status).toBe(403);
  });

  it('should restrict admin routes from instructors (403 Forbidden)', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(res.status).toBe(403);
  });
});

describe('2. Question Bank & Answer Key Secrecy', () => {
  it('should allow instructor to create a question', async () => {
    const res = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        topic: 'Data Structures',
        difficulty: 'medium',
        type: 'single',
        text: 'What is the time complexity of pushing to a dynamic array amortized?',
        options: [
          { id: 'A', text: 'O(1)' },
          { id: 'B', text: 'O(N)' },
          { id: 'C', text: 'O(log N)' },
          { id: 'D', text: 'O(N^2)' },
        ],
        correctOptionIds: ['A'],
        explanation: 'Amortized cost of append in dynamic arrays is O(1).',
        marks: 2,
      });

    expect(res.status).toBe(201);
    expect(res.body.question).toBeDefined();
    expect(res.body.question.correctOptionIds).toEqual(['A']);
    testQuestion = res.body.question;
  });

  it('should create a published test with this question', async () => {
    const res = await request(app)
      .post('/api/tests')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'Algorithms & Complexity Test',
        description: 'Mock test for complexity theory',
        durationMins: 10,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
        sections: [
          {
            name: 'Core',
            questionIds: [testQuestion._id],
          },
        ],
      });

    expect(res.status).toBe(201);
    const testId = res.body.test._id;

    // Publish it
    const pubRes = await request(app)
      .patch(`/api/tests/${testId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.test.status).toBe('published');
    publishedTest = pubRes.body.test;
  });

  it('CRITICAL SECURITY: Should NEVER leak correctOptionIds or explanation to student when fetching test or starting test', async () => {
    // 1. Check GET /api/tests/:id as student
    const testRes = await request(app)
      .get(`/api/tests/${publishedTest._id}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(testRes.status).toBe(200);
    const questions = testRes.body.test.sections[0].questionIds;
    expect(questions.length).toBe(1);
    expect(questions[0].correctOptionIds).toBeUndefined();
    expect(questions[0].explanation).toBeUndefined();

    // 2. Check POST /api/tests/:id/start as student
    const startRes = await request(app)
      .post(`/api/tests/${publishedTest._id}/start`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(startRes.status).toBe(201);
    const startQuestions = startRes.body.test.sections[0].questions;
    expect(startQuestions[0].correctOptionIds).toBeUndefined();
    expect(startQuestions[0].explanation).toBeUndefined();
  });
});

describe('3. Test Engine: Autosave, Timer, Single Attempt Enforcement & Server-side Grading', () => {
  let activeAttemptId;

  it('should enforce one-attempt-per-student rule (409 Conflict on second start after submission)', async () => {
    // Student resumes in-progress attempt
    const resumeRes = await request(app)
      .post(`/api/tests/${publishedTest._id}/start`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.message).toMatch(/Resuming/i);
    activeAttemptId = resumeRes.body.attempt._id;
  });

  it('should autosave answers and log integrity events', async () => {
    // Autosave answer 'A' (correct answer)
    const saveRes = await request(app)
      .put(`/api/attempts/${activeAttemptId}/answers`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          {
            questionId: testQuestion._id,
            selectedOptionIds: ['A'],
            markedForReview: false,
          },
        ],
      });

    expect(saveRes.status).toBe(200);
    expect(saveRes.body.success).toBe(true);

    // Log integrity tab-switch event
    const integRes = await request(app)
      .post(`/api/attempts/${activeAttemptId}/integrity`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ reason: 'visibility_change' });

    expect(integRes.status).toBe(200);
    expect(integRes.body.tabSwitches).toBe(1);
  });

  it('should submit test, grade server-side with correct score, and reveal answers only now', async () => {
    const submitRes = await request(app)
      .post(`/api/attempts/${activeAttemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(submitRes.status).toBe(200);
    expect(submitRes.body.attempt.status).toBe('submitted');
    expect(submitRes.body.attempt.score).toBe(2); // 2 marks for correct answer
    expect(submitRes.body.attempt.correctCount).toBe(1);
    expect(submitRes.body.attempt.percentage).toBe(100);

    // Fetch result view
    const resultRes = await request(app)
      .get(`/api/attempts/${activeAttemptId}/result`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(resultRes.status).toBe(200);
    expect(resultRes.body.review[0].correctOptionIds).toEqual(['A']);
    expect(resultRes.body.review[0].studentAnswer.isCorrect).toBe(true);
    expect(resultRes.body.rank).toBe(1);
  });

  it('should reject any subsequent attempt start for this student on this test', async () => {
    const startAgainRes = await request(app)
      .post(`/api/tests/${publishedTest._id}/start`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(startAgainRes.status).toBe(409);
    expect(startAgainRes.body.message).toMatch(/already submitted/i);
  });

  it('should generate downloadable PDF scorecard', async () => {
    const pdfRes = await request(app)
      .get(`/api/attempts/${activeAttemptId}/scorecard.pdf`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toBe('application/pdf');
  });

  it('should prevent other unauthorized students from viewing this student attempt result', async () => {
    // Register another student
    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Other Student',
      email: 'other.student@example.com',
      password: 'Password@123',
      role: 'student',
    });
    const otherToken = otherRes.body.token;

    const forbiddenRes = await request(app)
      .get(`/api/attempts/${activeAttemptId}/result`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(forbiddenRes.status).toBe(403);
  });
});

describe('4. CSV Validation & Reporting', () => {
  it('should provide a sample CSV template', async () => {
    const res = await request(app)
      .get('/api/questions/sample-csv')
      .set('Authorization', `Bearer ${instructorToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text).toContain('topic,difficulty,type,text');
  });

  it('should reject malformed CSV rows with row-level error breakdown', async () => {
    const invalidCsv = `topic,difficulty,type,text,optionA,optionB,correctOptionIds,marks
,superhard,invalidType,"Sample?",Option 1,Option 2,Z,notanumber`;

    const res = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${instructorToken}`)
      .attach('file', Buffer.from(invalidCsv), 'invalid.csv');

    expect(res.status).toBe(422);
    expect(res.body.errors.length).toBeGreaterThan(0);
    expect(res.body.errors[0].row).toBe(2);
  });
});
