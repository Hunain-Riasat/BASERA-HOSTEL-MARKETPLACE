const User = require('../models/User');
const Hostel = require('../models/Hostel');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('favorites');
  res.json({ success: true, data: user.favorites });
});

// Toggles a hostel in the logged-in student's saved list.
const toggle = asyncHandler(async (req, res) => {
  if (!(await Hostel.exists({ _id: req.params.hostelId }))) throw new ApiError(404, 'Hostel not found');
  const saved = req.user.favorites.some((f) => f.toString() === req.params.hostelId);
  const update = saved ? { $pull: { favorites: req.params.hostelId } } : { $addToSet: { favorites: req.params.hostelId } };
  const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
  res.json({ success: true, message: saved ? 'Removed from saved' : 'Saved', data: { saved: !saved, favorites: user.favorites } });
});

module.exports = { list, toggle };
