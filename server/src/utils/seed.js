// Usage: npm run seed   (wipes and refills the database with demo data)
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Hostel = require('../models/Hostel');
const Post = require('../models/Post');
const Booking = require('../models/Booking');
const Activity = require('../models/Activity');

const U = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const EXTRA = ['1622429420441-60dd67f737a6', '1555930112-0159bcdc3fe5', '1549675584-4d159a8fb92d', '1768289269971-6171457bed13', '1774556743949-f4734bd8393c'];

// name, area, university, gender, rent, walk, amenities, rating, reviews, cover photo, free beds, description
const HOSTELS = [
  ['Al-Noor Residency', 'Defence Road', 'COMSATS', 'Boys', 15500, 4, ['wifi', 'mess', 'ups'], 4.8, 126, '1709805619372-40de3f158e83', 6, 'Quiet, well-lit rooms with a daily mess and backup power. Four minutes from the COMSATS Lahore campus.'],
  ['Fatima Girls Hostel', 'Johar Town', 'UCP', 'Girls', 17000, 6, ['wifi', 'laundry', 'cctv'], 4.9, 88, '1616486232086-81d47190669a', 4, 'Women-only hostel with a lady warden, CCTV on every floor and an in-house laundry.'],
  ['Shalimar Boys Hostel', 'GT Road', 'UET', 'Boys', 13000, 6, ['wifi', 'mess'], 4.5, 64, '1636917754428-60ece5e521df', 3, 'Affordable shared rooms with a study hall, close to UET and public transport.'],
  ['Model Town Suites', 'Model Town', 'UMT', 'Boys', 22000, 12, ['ac', 'wifi', 'laundry'], 4.7, 51, '1632119289059-793dd347950f', 3, 'Air-conditioned two-bed suites with attached bathrooms and weekly laundry service.'],
  ["Gulberg Working Women's", 'Gulberg III', 'Main Blvd', 'Job-holders', 24000, 15, ['ac', 'cctv', 'mess'], 4.6, 42, '1642204525589-978a8117a6e5', 2, 'Safe, comfortable stay for working women near Main Boulevard offices.'],
  ['New Campus Lodge', 'Muslim Town', 'Punjab University', 'Boys', 9800, 9, ['mess', 'ups', 'wifi'], 4.3, 97, '1555854877-bab0e564b8d5', 5, 'Budget-friendly lodge popular with Punjab University students.'],
  ['Faisal Town Scholars Inn', 'Faisal Town', 'FAST', 'Boys', 11500, 5, ['wifi', 'ups', 'mess'], 4.4, 38, '1781415980730-bfcf192e38bc', 2, 'Study-focused hostel with fast WiFi, five minutes from FAST.'],
  ['Kinnaird Girls Residence', 'Jail Road', 'Kinnaird College', 'Girls', 16000, 7, ['wifi', 'cctv', 'ac'], 4.6, 33, '1564273795917-fe399b763988', 3, 'Secure residence for Kinnaird students with air-conditioned rooms.'],
];

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany(), Hostel.deleteMany(), Post.deleteMany(), Booking.deleteMany(), Activity.deleteMany()]);

  const admin = await User.create({ fullName: 'Tariq Aslam', username: 'tariq', email: 'admin@basera.pk', password: 'basera2026', role: 'admin', profile: { phone: '03001111111', city: 'Lahore', bio: 'Hostel owner and platform administrator.' } });
  const students = [];
  for (const [fullName, username, email, uni, phone] of [
    ['Ali Hassan', 'ali', 'ali@student.pk', 'COMSATS', '03002222222'],
    ['Hira Khan', 'hira', 'hira@student.pk', 'UCP', '03003333333'],
    ['Usman Raza', 'usman', 'usman@student.pk', 'UET', '03004444444'],
    ['Sana Malik', 'sana', 'sana@student.pk', 'Kinnaird College', '03005555555'],
  ]) students.push(await User.create({ fullName, username, email, password: 'basera2026', profile: { university: uni, phone, city: 'Lahore' } }));

  const hostels = await Hostel.insertMany(HOSTELS.map(([name, area, university, gender, rent, walkMinutes, amenities, rating, reviewsCount, cover, freeBeds, description], i) => ({
    name, area, university, gender, rent, walkMinutes, amenities, rating, reviewsCount, freeBeds, description, owner: admin._id,
    photos: [U(cover), ...[0, 1, 2, 3].map((k) => U(EXTRA[(i + k) % 5]))],
  })));

  await Post.insertMany([
    { title: 'Welcome to the new semester', body: 'Rooms are open for the new semester. Send your booking request early, as beds fill up quickly near the big universities.', category: 'announcement', author: admin._id },
    { title: 'Mess timings updated', body: 'From Monday, breakfast runs 7:00-9:00, lunch 1:00-2:30 and dinner 8:00-9:30 in all partner hostels with a mess.', category: 'notice', author: admin._id },
    { title: 'Student meet-up this Saturday', body: 'Join us for a casual meet-up for hostel residents and new students. Tea and snacks are on us.', category: 'event', author: admin._id },
    { title: 'Refer a friend, save one week of rent', body: 'Refer a friend who books through Basera and both of you get one week of rent off your next month.', category: 'offer', author: admin._id },
  ]);

  const day = (n) => new Date(Date.now() + n * 864e5);
  await Booking.insertMany([
    { hostel: hostels[0]._id, student: students[0]._id, moveInDate: day(10), stay: '1 semester', rent: hostels[0].rent, status: 'pending' },
    { hostel: hostels[2]._id, student: students[2]._id, moveInDate: day(14), stay: '1 year', rent: hostels[2].rent, status: 'pending' },
    { hostel: hostels[1]._id, student: students[1]._id, moveInDate: day(7), stay: '1 semester', rent: hostels[1].rent, status: 'accepted' },
  ]);
  await Hostel.updateOne({ _id: hostels[1]._id }, { $inc: { freeBeds: -1 } });
  await Activity.insertMany([
    ...students.map((s) => ({ actor: s._id, type: 'register', message: `${s.fullName} created a student account` })),
    { actor: admin._id, type: 'post-create', message: `${admin.fullName} published "Welcome to the new semester"` },
  ]);

  console.log('Seeded. Demo logins (password basera2026):\n  Admin:   admin@basera.pk  (or username "tariq")\n  Student: ali@student.pk   (or username "ali")');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
