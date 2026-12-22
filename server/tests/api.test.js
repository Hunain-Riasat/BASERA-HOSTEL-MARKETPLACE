// End-to-end API tests: real Express app + real MongoDB (basera_test).
// Run: npm test   (needs MongoDB running; set MONGO_URI_TEST to override the default)
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/basera_test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.BCRYPT_ROUNDS = '4';
process.env.AUTH_RATE_LIMIT_MAX = '1000';

let request, agentFor, mongoose, User, Hostel, Booking;
const admin = { fullName: 'Test Admin', username: 'testadmin', email: 'testadmin@basera.pk', password: 'adminpass1' };
const stu = { fullName: 'Sara Student', username: 'sara', email: 'sara@student.pk', password: 'studentpass1' };
const stu2 = { fullName: 'Bilal Student', username: 'bilal', email: 'bilal@student.pk', password: 'studentpass2' };
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);

before(async () => {
  const app = require('../src/app');
  const supertest = require('supertest');
  request = supertest(app); agentFor = () => supertest.agent(app);
  mongoose = require('mongoose'); User = require('../src/models/User'); Hostel = require('../src/models/Hostel'); Booking = require('../src/models/Booking');
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await User.syncIndexes(); await Booking.syncIndexes();
  await User.create({ ...admin, role: 'admin' });
});
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const login = async (agent, identifier, password) => agent.post('/api/auth/login').send({ identifier, password });
const ctx = {};

describe('Authentication', () => {
  test('student registration succeeds, forces role=student and hashes the password', async () => {
    const a = agentFor();
    const res = await a.post('/api/auth/register').send({ ...stu, role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.role, 'student');
    assert.equal(res.body.data.password, undefined);
    assert.match(res.headers['set-cookie'][0], /HttpOnly/);
    const raw = await User.findOne({ email: stu.email }).select('+password');
    assert.match(raw.password, /^\$2[aby]\$/);
    ctx.studentId = res.body.data._id;
  });
  test('duplicate email and username are rejected', async () => {
    const r1 = await request.post('/api/auth/register').send({ ...stu, username: 'other' });
    assert.equal(r1.status, 409);
    const r2 = await request.post('/api/auth/register').send({ ...stu, email: 'other@x.pk' });
    assert.equal(r2.status, 409);
  });
  test('validation: weak password, bad email, missing name', async () => {
    assert.equal((await request.post('/api/auth/register').send({ ...stu2, password: 'short' })).status, 400);
    assert.equal((await request.post('/api/auth/register').send({ ...stu2, password: 'allletters' })).status, 400);
    assert.equal((await request.post('/api/auth/register').send({ ...stu2, email: 'nope' })).status, 400);
    assert.equal((await request.post('/api/auth/register').send({ ...stu2, fullName: '' })).status, 400);
  });
  test('login works with email and with username; wrong credentials give 401', async () => {
    assert.equal((await login(agentFor(), stu.email, stu.password)).status, 200);
    assert.equal((await login(agentFor(), stu.username.toUpperCase(), stu.password)).status, 200);
    const bad = await login(agentFor(), stu.email, 'wrongpass1');
    assert.equal(bad.status, 401);
    assert.equal((await login(agentFor(), 'ghost@x.pk', 'wrongpass1')).body.message, bad.body.message);
  });
  test('NoSQL operator injection in login is rejected', async () => {
    const res = await request.post('/api/auth/login').send({ identifier: { $gt: '' }, password: { $gt: '' } });
    assert.equal(res.status, 400);
  });
  test('session persists via cookie (/me), and logout clears it', async () => {
    const a = agentFor(); await login(a, stu.email, stu.password);
    assert.equal((await a.get('/api/auth/me')).body.data.email, stu.email);
    assert.equal((await a.post('/api/auth/logout')).status, 200);
    assert.equal((await a.get('/api/auth/me')).status, 401);
  });
  test('protected endpoints block anonymous requests and forged tokens', async () => {
    assert.equal((await request.get('/api/auth/me')).status, 401);
    assert.equal((await request.get('/api/admin/dashboard')).status, 401);
    assert.equal((await request.get('/api/auth/me').set('Authorization', 'Bearer forged.token.here')).status, 401);
  });
  test('forgot / reset password flow', async () => {
    const f = await request.post('/api/auth/forgot-password').send({ identifier: stu.email });
    assert.equal(f.status, 200);
    const token = f.body.devResetUrl.split('/').pop();
    assert.equal((await request.post('/api/auth/reset-password/' + token).send({ password: 'newpass123' })).status, 200);
    assert.equal((await request.post('/api/auth/reset-password/' + token).send({ password: 'again12345' })).status, 400); // single use
    assert.equal((await login(agentFor(), stu.email, 'newpass123')).status, 200);
    stu.password = 'newpass123';
    const unknown = await request.post('/api/auth/forgot-password').send({ identifier: 'nobody@x.pk' });
    assert.equal(unknown.status, 200); assert.equal(unknown.body.devResetUrl, undefined); // no account enumeration
  });
  test('change password requires the current password', async () => {
    const a = agentFor(); await login(a, stu.email, stu.password);
    assert.equal((await a.put('/api/auth/password').send({ currentPassword: 'wrong12345', newPassword: 'another123' })).status, 400);
    assert.equal((await a.put('/api/auth/password').send({ currentPassword: stu.password, newPassword: 'another123' })).status, 200);
    stu.password = 'another123';
  });
  test('responses carry security headers', async () => {
    const res = await request.get('/api/health');
    assert.ok(res.headers['content-security-policy']); assert.equal(res.headers['x-powered-by'], undefined);
  });
});

describe('Role-based access control', () => {
  test('students cannot reach any admin-only endpoint', async () => {
    const a = agentFor(); await login(a, stu.email, stu.password);
    for (const [m, u] of [['get', '/api/admin/dashboard'], ['get', '/api/admin/users'], ['get', '/api/students'], ['post', '/api/posts'], ['post', '/api/hostels'], ['get', '/api/bookings']]) {
      assert.equal((await a[m](u).send({})).status, 403, `${m} ${u}`);
    }
    assert.equal((await a.put(`/api/admin/users/${ctx.studentId}/role`).send({ role: 'admin' })).status, 403);
  });
  test('student can read and edit only their own record, and cannot escalate', async () => {
    const other = await request.post('/api/auth/register').send(stu2); ctx.student2Id = other.body.data._id;
    const a = agentFor(); await login(a, stu.email, stu.password);
    assert.equal((await a.get(`/api/students/${ctx.studentId}`)).status, 200);
    assert.equal((await a.get(`/api/students/${ctx.student2Id}`)).status, 403);
    assert.equal((await a.put(`/api/students/${ctx.student2Id}`).send({ fullName: 'Hacked' })).status, 403);
    const res = await a.put(`/api/students/${ctx.studentId}`).send({ fullName: 'Sara Updated', role: 'admin', status: 'inactive', profile: { university: 'LUMS', phone: '0300 1234567' } });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.fullName, 'Sara Updated'); assert.equal(res.body.data.role, 'student'); assert.equal(res.body.data.status, 'active');
    assert.equal(res.body.data.profile.phone, '03001234567');
    assert.equal((await a.delete(`/api/students/${ctx.studentId}`)).status, 403);
  });
});

describe('Admin: students and users', () => {
  const a = () => ctx.admin;
  before(async () => { ctx.admin = agentFor(); assert.equal((await login(ctx.admin, 'testadmin', admin.password)).status, 200); });
  test('dashboard returns totals, recent registrations and activities', async () => {
    const res = await a().get('/api/admin/dashboard');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.totals.students, 2); assert.equal(res.body.data.totals.admins, 1);
    assert.equal(res.body.data.registrationsByDay.length, 7);
    const today = res.body.data.registrationsByDay[6]; // sign-ups made just now must land in the last bucket, in any server timezone
    assert.equal(today.count, 3); assert.equal(res.body.data.bookingsByStatus && typeof res.body.data.bookingsByStatus, 'object');
    assert.ok(res.body.data.recentRegistrations.length >= 2); assert.ok(res.body.data.recentActivities.length >= 1);
  });
  test('student list supports search, status filter and pagination', async () => {
    const all = await a().get('/api/students?limit=1');
    assert.equal(all.body.data.length, 1); assert.equal(all.body.pagination.total, 2); assert.equal(all.body.pagination.pages, 2);
    assert.equal((await a().get('/api/students?search=bilal')).body.data.length, 1);
    assert.equal((await a().get('/api/students?search=lums')).body.data.length, 1);
    assert.equal((await a().get('/api/students?status=inactive')).body.data.length, 0);
    assert.equal((await a().get('/api/students?search[$ne]=x')).status, 200); // operator objects are coerced away
  });
  test('admin can view, create, edit, deactivate (blocking login) and delete a student', async () => {
    const detail = await a().get(`/api/students/${ctx.student2Id}`);
    assert.equal(detail.body.data.stats.bookings, 0);
    const created = await a().post('/api/students').send({ fullName: 'Created By Admin', username: 'createdby', email: 'cb@x.pk', password: 'password99' });
    assert.equal(created.status, 201); const id = created.body.data._id;
    assert.equal((await a().put(`/api/students/${id}`).send({ fullName: 'Renamed', profile: { university: 'FAST' } })).body.data.fullName, 'Renamed');
    assert.equal((await a().put(`/api/admin/users/${id}/status`).send({ status: 'inactive' })).status, 200);
    assert.equal((await login(agentFor(), 'cb@x.pk', 'password99')).status, 403);
    assert.equal((await a().put(`/api/admin/users/${id}/status`).send({ status: 'active' })).status, 200);
    assert.equal((await login(agentFor(), 'cb@x.pk', 'password99')).status, 200);
    assert.equal((await a().delete(`/api/students/${id}`)).status, 200);
    assert.equal((await a().get(`/api/students/${id}`)).status, 404);
  });
  test('a deactivated user with a live session is locked out immediately', async () => {
    const s = agentFor(); await login(s, stu2.email, stu2.password);
    await a().put(`/api/admin/users/${ctx.student2Id}/status`).send({ status: 'inactive' });
    assert.equal((await s.get('/api/auth/me')).status, 403);
    await a().put(`/api/admin/users/${ctx.student2Id}/status`).send({ status: 'active' });
  });
  test('role management: promote/demote, but never yourself and never the last admin', async () => {
    const me = (await a().get('/api/auth/me')).body.data._id;
    assert.equal((await a().put(`/api/admin/users/${me}/role`).send({ role: 'student' })).status, 400);
    assert.equal((await a().put(`/api/admin/users/${me}/status`).send({ status: 'inactive' })).status, 400);
    assert.equal((await a().delete(`/api/admin/users/${me}`)).status, 400);
    assert.equal((await a().put(`/api/admin/users/${ctx.student2Id}/role`).send({ role: 'superuser' })).status, 400);
    assert.equal((await a().put(`/api/admin/users/${ctx.student2Id}/role`).send({ role: 'admin' })).body.data.role, 'admin');
    assert.equal((await a().get('/api/admin/users?role=admin')).body.pagination.total, 2);
    assert.equal((await a().put(`/api/admin/users/${ctx.student2Id}/role`).send({ role: 'student' })).body.data.role, 'student');
    assert.equal((await a().get('/api/students/not-an-id')).status, 400);
  });
});

describe('Posts (MongoDB CRUD)', () => {
  test('admin creates, reads, edits, searches and deletes; students read only', async () => {
    const ad = agentFor(); await login(ad, admin.email, admin.password);
    const st = agentFor(); await login(st, stu.email, stu.password);
    assert.equal((await ad.post('/api/posts').send({ title: 'Hi', body: 'short' })).status, 400);
    const c = await ad.post('/api/posts').send({ title: 'Mess timings', body: 'Dinner is now at 8pm sharp.', category: 'notice' });
    assert.equal(c.status, 201); const id = c.body.data._id;
    assert.equal((await st.get(`/api/posts/${id}`)).body.data.title, 'Mess timings');
    assert.equal((await st.get('/api/posts?search=dinner')).body.data.length, 1);
    assert.equal((await st.get('/api/posts?category=event')).body.data.length, 0);
    assert.equal((await st.put(`/api/posts/${id}`).send({ title: 'x'.repeat(5) })).status, 403);
    assert.equal((await st.delete(`/api/posts/${id}`)).status, 403);
    assert.equal((await ad.put(`/api/posts/${id}`).send({ title: 'Mess timings v2' })).body.data.title, 'Mess timings v2');
    assert.equal((await ad.delete(`/api/posts/${id}`)).status, 200);
    assert.equal((await ad.get(`/api/posts/${id}`)).status, 404);
    assert.equal((await request.get('/api/posts')).status, 401);
  });
});

describe('Hostels, bookings and favourites', () => {
  test('hostel CRUD is admin-only, browsing is public, validation applies', async () => {
    const ad = agentFor(); await login(ad, admin.email, admin.password);
    const bad = await ad.post('/api/hostels').send({ name: 'X', area: 'Y', university: 'Z', gender: 'Aliens', rent: 5 });
    assert.equal(bad.status, 400);
    const c = await ad.post('/api/hostels').send({ name: 'Test Hostel', area: 'Johar Town', university: 'UCP', gender: 'Girls', rent: 14000, freeBeds: 1, amenities: ['wifi', 'ac'], photos: ['https://example.com/a.jpg'] });
    assert.equal(c.status, 201); ctx.hostelId = c.body.data._id;
    assert.equal((await ad.post('/api/hostels').send({ name: 'Bad Photo', area: 'Y1', university: 'Z1', gender: 'Boys', rent: 5000, photos: ['javascript:alert(1)'] })).status, 400);
    const pub = await request.get('/api/hostels?gender=Girls&maxRent=15000&search=johar&sort=price');
    assert.equal(pub.body.data.length, 1); assert.deepEqual(pub.body.areas, ['Johar Town']);
    assert.equal((await request.get('/api/hostels?maxRent=1000')).body.data.length, 0);
    assert.equal((await request.get(`/api/hostels/${ctx.hostelId}`)).body.data.name, 'Test Hostel');
    assert.equal((await ad.put(`/api/hostels/${ctx.hostelId}`).send({ name: 'Test Hostel 2', area: 'Johar Town', university: 'UCP', gender: 'Girls', rent: 15000, freeBeds: 1 })).body.data.rent, 15000);
    assert.equal((await request.post('/api/hostels').send({})).status, 401);
  });
  test('booking flow: request, duplicate guard, accept (bed count), decline, cancel, ownership', async () => {
    const ad = agentFor(); await login(ad, admin.email, admin.password);
    const s1 = agentFor(); await login(s1, stu.email, stu.password);
    const s2 = agentFor(); await login(s2, stu2.email, stu2.password);
    assert.equal((await s1.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: '2020-01-01' })).status, 400);
    assert.equal((await ad.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow })).status, 403); // admins don't book
    const b1 = await s1.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow, stay: '1 year' });
    assert.equal(b1.status, 201); assert.equal(b1.body.data.status, 'pending'); assert.equal(b1.body.data.rent, 15000);
    assert.equal((await s1.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow })).status, 409);
    const b2 = await s2.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow });
    assert.equal(b2.status, 201);
    assert.equal((await s1.get('/api/bookings/mine')).body.data.length, 1);
    assert.equal((await s1.put(`/api/bookings/${b2.body.data._id}/cancel`)).status, 404); // not theirs
    assert.equal((await s1.put(`/api/bookings/${b1.body.data._id}/status`).send({ status: 'accepted' })).status, 403);
    assert.equal((await ad.get('/api/bookings?status=pending')).body.pagination.total, 2);
    const acc = await ad.put(`/api/bookings/${b1.body.data._id}/status`).send({ status: 'accepted' });
    assert.equal(acc.body.data.status, 'accepted');
    assert.equal((await Hostel.findById(ctx.hostelId)).freeBeds, 0);
    assert.equal((await ad.put(`/api/bookings/${b2.body.data._id}/status`).send({ status: 'accepted' })).status, 400); // full
    assert.equal((await ad.put(`/api/bookings/${b1.body.data._id}/status`).send({ status: 'declined' })).status, 400); // already decided
    assert.equal((await ad.put(`/api/bookings/${b2.body.data._id}/status`).send({ status: 'declined' })).body.data.status, 'declined');
    assert.equal((await s1.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow })).status, 400); // no beds
    assert.equal((await ad.delete(`/api/bookings/${b1.body.data._id}`)).status, 200); // frees the bed again
    assert.equal((await Hostel.findById(ctx.hostelId)).freeBeds, 1);
    const b3 = await s2.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow });
    assert.equal((await s2.put(`/api/bookings/${b3.body.data._id}/cancel`)).body.data.status, 'cancelled');
    assert.equal((await s2.put(`/api/bookings/${b3.body.data._id}/cancel`)).status, 400);
  });
  test('favourites toggle on and off; students only', async () => {
    const s1 = agentFor(); await login(s1, stu.email, stu.password);
    assert.equal((await s1.post(`/api/favorites/${ctx.hostelId}`)).body.data.saved, true);
    assert.equal((await s1.get('/api/favorites')).body.data.length, 1);
    assert.equal((await s1.post(`/api/favorites/${ctx.hostelId}`)).body.data.saved, false);
    assert.equal((await s1.get('/api/favorites')).body.data.length, 0);
    assert.equal((await s1.post('/api/favorites/507f1f77bcf86cd799439011')).status, 404);
    const ad = agentFor(); await login(ad, admin.email, admin.password);
    assert.equal((await ad.post(`/api/favorites/${ctx.hostelId}`)).status, 403);
  });
  test('deleting a hostel removes its bookings and saved references', async () => {
    const ad = agentFor(); await login(ad, admin.email, admin.password);
    const s1 = agentFor(); await login(s1, stu.email, stu.password);
    await s1.post(`/api/favorites/${ctx.hostelId}`);
    await s1.post('/api/bookings').send({ hostelId: ctx.hostelId, moveInDate: tomorrow });
    assert.equal((await ad.delete(`/api/hostels/${ctx.hostelId}`)).status, 200);
    assert.equal(await Booking.countDocuments({ hostel: ctx.hostelId }), 0);
    assert.equal((await s1.get('/api/favorites')).body.data.length, 0);
    assert.equal((await User.findOne({ email: stu.email })).favorites.length, 0);
  });
});

describe('Error handling', () => {
  test('unknown routes and malformed JSON return JSON errors', async () => {
    const nf = await request.get('/api/nope'); assert.equal(nf.status, 404); assert.equal(nf.body.success, false);
    const bad = await request.post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    assert.equal(bad.status, 400);
  });
});
