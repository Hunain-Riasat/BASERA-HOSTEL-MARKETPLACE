const Hostel = require('../models/Hostel');
const Booking = require('../models/Booking');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, getPage, pageMeta, str } = require('../utils/query');
const { logActivity } = require('../services/activityService');

const FIELDS = ['name', 'area', 'university', 'gender', 'rent', 'walkMinutes', 'amenities', 'description', 'freeBeds', 'photos'];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// Public: anyone can browse hostels.
const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 50, 100);
  const filter = {};
  const q = str(req.query.search);
  if (q) { const re = new RegExp(escapeRegex(q), 'i'); filter.$or = [{ name: re }, { area: re }, { university: re }]; }
  if (['Boys', 'Girls', 'Job-holders'].includes(req.query.gender)) filter.gender = req.query.gender;
  if (str(req.query.area)) filter.area = str(req.query.area);
  const max = Number(req.query.maxRent);
  if (max > 0) filter.rent = { $lte: max };
  const sort = { price: { rent: 1 }, rating: { rating: -1 }, walk: { walkMinutes: 1 }, newest: { createdAt: -1 } }[req.query.sort] || { rating: -1, createdAt: -1 };
  const [data, total, areas] = await Promise.all([
    Hostel.find(filter).sort(sort).skip(skip).limit(limit),
    Hostel.countDocuments(filter),
    Hostel.distinct('area'),
  ]);
  res.json({ success: true, data, areas: areas.sort(), pagination: pageMeta(total, page, limit) });
});

const getOne = asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.params.id).populate('owner', 'fullName');
  if (!hostel) throw new ApiError(404, 'Hostel not found');
  res.json({ success: true, data: hostel });
});

const create = asyncHandler(async (req, res) => {
  const hostel = await Hostel.create({ ...pick(req.body), owner: req.user._id });
  await logActivity(req.user, 'hostel-create', `${req.user.fullName} listed "${hostel.name}"`);
  res.status(201).json({ success: true, message: 'Hostel published', data: hostel });
});

const update = asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.params.id);
  if (!hostel) throw new ApiError(404, 'Hostel not found');
  hostel.set(pick(req.body));
  await hostel.save();
  await logActivity(req.user, 'hostel-update', `${req.user.fullName} updated "${hostel.name}"`);
  res.json({ success: true, message: 'Hostel updated', data: hostel });
});

const remove = asyncHandler(async (req, res) => {
  const hostel = await Hostel.findByIdAndDelete(req.params.id);
  if (!hostel) throw new ApiError(404, 'Hostel not found');
  await Promise.all([
    Booking.deleteMany({ hostel: hostel._id }),
    User.updateMany({ favorites: hostel._id }, { $pull: { favorites: hostel._id } }),
  ]);
  await logActivity(req.user, 'hostel-delete', `${req.user.fullName} removed "${hostel.name}"`);
  res.json({ success: true, message: 'Hostel deleted' });
});

module.exports = { list, getOne, create, update, remove };
