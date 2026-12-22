const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret } = require('../config/env');
const { COOKIE_NAME } = require('../utils/token');

// Verifies the JWT (httpOnly cookie, or "Authorization: Bearer" for API clients) and loads the user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  const token = req.cookies?.[COOKIE_NAME] || (header?.startsWith('Bearer ') ? header.slice(7) : null);
  if (!token) throw new ApiError(401, 'Please log in to continue');

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'This account no longer exists');
  if (user.status !== 'active') throw new ApiError(403, 'This account has been deactivated');
  req.user = user;
  next();
});

// Role-based authorization. Always runs on the server, never only in the UI.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  next();
};

// Attaches req.user when a valid token is present, but never blocks the request (public pages).
const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    await new Promise((resolve, reject) => protect(req, res, (e) => (e ? reject(e) : resolve())));
  } catch { /* guests are fine */ }
  next();
});

module.exports = { protect, authorize, optionalAuth };
