const User = require('../models/User');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, getPage, pageMeta, str } = require('../utils/query');
const { pickUpdates, applyUpdates, PROFILE_FIELDS } = require('./authController');
const { logActivity } = require('../services/activityService');

const isAdmin = (u) => u.role === 'admin';

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 10, 50);
  const filter = { role: 'student' };
  const q = str(req.query.search);
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ fullName: re }, { email: re }, { username: re }, { 'profile.university': re }];
  }
  if (['active', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  const sort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { fullName: 1 } }[req.query.sort] || { createdAt: -1 };
  const [data, total] = await Promise.all([User.find(filter).sort(sort).skip(skip).limit(limit), User.countDocuments(filter)]);
  res.json({ success: true, data, pagination: pageMeta(total, page, limit) });
});

// Students may read only their own record. Admins may read any student.
const getOne = asyncHandler(async (req, res) => {
  if (!isAdmin(req.user) && req.params.id !== req.user.id) throw new ApiError(403, 'You can only view your own record');
  const student = await User.findOne({ _id: req.params.id, role: 'student' });
  if (!student) throw new ApiError(404, 'Student not found');
  const bookings = await Booking.find({ student: student._id }).sort({ createdAt: -1 }).limit(5).populate('hostel', 'name area');
  const stats = {
    bookings: await Booking.countDocuments({ student: student._id }),
    accepted: await Booking.countDocuments({ student: student._id, status: 'accepted' }),
    saved: student.favorites.length,
  };
  res.json({ success: true, data: { ...student.toJSON(), stats, recentBookings: bookings } });
});

const create = asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body;
  const student = new User({ fullName, username, email, password, role: 'student' });
  PROFILE_FIELDS.forEach((k) => { if (typeof req.body.profile?.[k] === 'string') student.set(`profile.${k}`, req.body.profile[k]); });
  await student.save();
  await logActivity(req.user, 'student-create', `${req.user.fullName} registered student ${student.fullName}`);
  res.status(201).json({ success: true, message: 'Student registered', data: student });
});

const update = asyncHandler(async (req, res) => {
  const self = req.params.id === req.user.id;
  if (!isAdmin(req.user) && !self) throw new ApiError(403, 'You can only edit your own record');
  const student = await User.findOne({ _id: req.params.id, role: 'student' });
  if (!student) throw new ApiError(404, 'Student not found');
  // Only admins may change account status; students can never touch role or status.
  await applyUpdates(student, pickUpdates(req.body, isAdmin(req.user)));
  if (isAdmin(req.user) && !self) await logActivity(req.user, 'student-update', `${req.user.fullName} updated student ${student.fullName}`);
  res.json({ success: true, message: 'Student updated', data: student });
});

const remove = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: 'student' });
  if (!student) throw new ApiError(404, 'Student not found');
  await Booking.deleteMany({ student: student._id });
  await student.deleteOne();
  await logActivity(req.user, 'student-delete', `${req.user.fullName} deleted student ${student.fullName}`);
  res.json({ success: true, message: 'Student deleted' });
});

module.exports = { list, getOne, create, update, remove };
