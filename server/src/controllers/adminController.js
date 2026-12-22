const User = require('../models/User');
const Post = require('../models/Post');
const Hostel = require('../models/Hostel');
const Booking = require('../models/Booking');
const Activity = require('../models/Activity');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, getPage, pageMeta, str } = require('../utils/query');
const { logActivity } = require('../services/activityService');

// Day buckets are calculated in one fixed timezone (default Pakistan) so "today" matches what the admin sees,
// whatever timezone the server runs in. Change it with APP_TIMEZONE in .env.
const TZ = process.env.APP_TIMEZONE || 'Asia/Karachi';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }); // YYYY-MM-DD

const dashboard = asyncHandler(async (req, res) => {
  const dayKeys = Array.from({ length: 7 }, (_, i) => dayFmt.format(new Date(Date.now() - (6 - i) * 864e5)));
  const since = new Date(Date.now() - 8 * 864e5); // a little wider than 7 days; only the 7 keys above are used
  const [totalUsers, students, admins, posts, hostels, bookings, pending, recentRegistrations, recentActivities, byDay, bedAgg, byStatus] = await Promise.all([
    User.countDocuments(), User.countDocuments({ role: 'student' }), User.countDocuments({ role: 'admin' }),
    Post.countDocuments(), Hostel.countDocuments(), Booking.countDocuments(), Booking.countDocuments({ status: 'pending' }),
    User.find().sort({ createdAt: -1 }).limit(5),
    Activity.find().sort({ createdAt: -1 }).limit(8).populate('actor', 'fullName'),
    User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, count: { $sum: 1 } } }]),
    Hostel.aggregate([{ $group: { _id: null, free: { $sum: '$freeBeds' } } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(byDay.map((d) => [d._id, d.count]));
  const registrationsByDay = dayKeys.map((key) => ({ date: key, count: counts[key] || 0 }));
  const bookingsByStatus = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
  res.json({
    success: true,
    data: {
      totals: { users: totalUsers, students, admins, posts, hostels, bookings, pendingBookings: pending, freeBeds: bedAgg[0]?.free || 0 },
      recentRegistrations, recentActivities, registrationsByDay, bookingsByStatus,
    },
  });
});

const users = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 10, 50);
  const filter = {};
  const q = str(req.query.search);
  if (q) { const re = new RegExp(escapeRegex(q), 'i'); filter.$or = [{ fullName: re }, { email: re }, { username: re }]; }
  if (['student', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (['active', 'inactive'].includes(req.query.status)) filter.status = req.query.status;
  const [data, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit), User.countDocuments(filter)]);
  res.json({ success: true, data, pagination: pageMeta(total, page, limit) });
});

const setRole = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new ApiError(400, 'You cannot change your own role');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.role = req.body.role;
  await user.save();
  await logActivity(req.user, 'role-change', `${req.user.fullName} made ${user.fullName} ${user.role === 'admin' ? 'an admin' : 'a student'}`);
  res.json({ success: true, message: 'Role updated', data: user });
});

const setStatus = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new ApiError(400, 'You cannot deactivate your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.status = req.body.status;
  await user.save();
  await logActivity(req.user, 'status-change', `${req.user.fullName} set ${user.fullName} to ${user.status}`);
  res.json({ success: true, message: `Account ${user.status === 'active' ? 'activated' : 'deactivated'}`, data: user });
});

const removeUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new ApiError(400, 'You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) throw new ApiError(400, 'The last admin cannot be deleted');
  await Booking.deleteMany({ student: user._id });
  await user.deleteOne();
  await logActivity(req.user, 'user-delete', `${req.user.fullName} deleted user ${user.fullName}`);
  res.json({ success: true, message: 'User deleted' });
});

module.exports = { dashboard, users, setRole, setStatus, removeUser };
