const Booking = require('../models/Booking');
const Hostel = require('../models/Hostel');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPage, pageMeta } = require('../utils/query');
const { logActivity } = require('../services/activityService');

const populate = [{ path: 'hostel', select: 'name area university photos rent' }, { path: 'student', select: 'fullName email profile.phone profile.university' }];

// Student: request a bed.
const create = asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.body.hostelId);
  if (!hostel) throw new ApiError(404, 'Hostel not found');
  if (hostel.freeBeds < 1) throw new ApiError(400, 'No free beds left in this hostel');
  const booking = await Booking.create({
    hostel: hostel._id, student: req.user._id, moveInDate: req.body.moveInDate,
    stay: req.body.stay || '1 semester', rent: hostel.rent,
  });
  await logActivity(req.user, 'booking-create', `${req.user.fullName} requested a bed at "${hostel.name}"`);
  await booking.populate(populate);
  res.status(201).json({ success: true, message: 'Booking request sent', data: booking });
});

// Student: own bookings only.
const mine = asyncHandler(async (req, res) => {
  const data = await Booking.find({ student: req.user._id }).sort({ createdAt: -1 }).populate(populate);
  res.json({ success: true, data });
});

const cancel = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, student: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status !== 'pending') throw new ApiError(400, 'Only pending requests can be cancelled');
  booking.status = 'cancelled';
  await booking.save();
  await booking.populate(populate);
  res.json({ success: true, message: 'Request cancelled', data: booking });
});

// Admin: all requests.
const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 10, 50);
  const filter = {};
  if (['pending', 'accepted', 'declined', 'cancelled'].includes(req.query.status)) filter.status = req.query.status;
  const [data, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(populate),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data, pagination: pageMeta(total, page, limit) });
});

const decide = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status !== 'pending') throw new ApiError(400, `This request was already ${booking.status}`);
  const { status } = req.body;
  if (status === 'accepted') {
    // Atomic decrement: two admins accepting at once can never push free beds below zero.
    const hostel = await Hostel.findOneAndUpdate({ _id: booking.hostel, freeBeds: { $gt: 0 } }, { $inc: { freeBeds: -1 } });
    if (!hostel) throw new ApiError(400, 'No free beds left in this hostel');
  }
  booking.status = status;
  await booking.save();
  await booking.populate(populate);
  await logActivity(req.user, 'booking-decide', `${req.user.fullName} ${status} ${booking.student?.fullName || 'a student'}'s request`);
  res.json({ success: true, message: status === 'accepted' ? 'Booking accepted' : 'Request declined', data: booking });
});

const remove = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status === 'accepted') await Hostel.updateOne({ _id: booking.hostel }, { $inc: { freeBeds: 1 } });
  res.json({ success: true, message: 'Booking deleted' });
});

module.exports = { create, mine, cancel, list, decide, remove };
