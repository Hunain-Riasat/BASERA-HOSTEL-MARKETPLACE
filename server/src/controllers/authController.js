const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendToken, clearToken } = require('../utils/token');
const { logActivity } = require('../services/activityService');
const { isProd, clientUrls } = require('../config/env');

const PROFILE_FIELDS = ['phone', 'university', 'city', 'gender', 'bio'];

// Copies only whitelisted fields so clients can never set role, status or password this way.
const pickUpdates = (body, allowStatus = false) => {
  const out = {};
  ['fullName', 'username', 'email'].forEach((k) => { if (typeof body[k] === 'string') out[k] = body[k]; });
  if (allowStatus && typeof body.status === 'string') out.status = body.status;
  if (body.profile && typeof body.profile === 'object') {
    PROFILE_FIELDS.forEach((k) => { if (typeof body.profile[k] === 'string') out[`profile.${k}`] = body.profile[k]; });
  }
  return out;
};

const applyUpdates = async (user, updates) => {
  Object.entries(updates).forEach(([k, v]) => user.set(k, v));
  await user.save(); // runs schema validation and unique-index checks
  return user;
};

const register = asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body;
  const user = new User({ fullName, username, email, password, role: 'student' }); // public sign-up is always a student
  PROFILE_FIELDS.forEach((k) => { if (typeof req.body.profile?.[k] === 'string') user.set(`profile.${k}`, req.body.profile[k]); });
  await user.save();
  await logActivity(user, 'register', `${user.fullName} created a student account`);
  sendToken(res, user);
  res.status(201).json({ success: true, message: 'Account created', data: user });
});

const login = asyncHandler(async (req, res) => {
  const identifier = req.body.identifier.toLowerCase();
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');
  // Same message for unknown user and wrong password so attackers cannot probe for accounts.
  if (!user || !(await user.comparePassword(req.body.password))) throw new ApiError(401, 'Wrong email/username or password');
  if (user.status !== 'active') throw new ApiError(403, 'This account has been deactivated. Contact the administrator');
  user.lastLogin = new Date();
  await user.save({ validateModifiedOnly: true });
  await logActivity(user, 'login', `${user.fullName} logged in`);
  sendToken(res, user);
  res.json({ success: true, message: 'Logged in', data: user });
});

const me = asyncHandler(async (req, res) => res.json({ success: true, data: req.user }));

const logout = (req, res) => {
  clearToken(res);
  res.json({ success: true, message: 'Logged out' });
};

const updateProfile = asyncHandler(async (req, res) => {
  const user = await applyUpdates(req.user, pickUpdates(req.body)); // status is not self-editable
  res.json({ success: true, message: 'Profile updated', data: user });
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect');
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed' });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const identifier = req.body.identifier.toLowerCase();
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }], status: 'active' });
  const payload = { success: true, message: 'If an account exists, a reset link has been generated' };
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(raw).digest('hex');
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateModifiedOnly: true });
    const resetUrl = `${clientUrls[0]}/reset-password/${raw}`;
    // No mail server in this project: the link is printed in the server console, and in development
    // it is also returned so the flow can be demonstrated. Never returned in production.
    console.log(`[password reset] ${user.email}: ${resetUrl}`);
    if (!isProd) payload.devResetUrl = resetUrl;
  }
  res.json(payload);
});

const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ passwordResetToken: hashed, passwordResetExpires: { $gt: new Date() } })
    .select('+passwordResetToken +passwordResetExpires');
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password updated. You can log in now' });
});

module.exports = { register, login, me, logout, updateProfile, changePassword, forgotPassword, resetPassword, pickUpdates, applyUpdates, PROFILE_FIELDS };
