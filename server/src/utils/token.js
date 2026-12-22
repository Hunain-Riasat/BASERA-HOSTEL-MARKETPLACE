const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn, isProd, cookieSameSite } = require('../config/env');

const COOKIE_NAME = 'basera_token';

const signToken = (id) => jwt.sign({ id }, jwtSecret, { expiresIn: jwtExpiresIn });

const cookieOptions = () => ({
  httpOnly: true,
  secure: isProd || cookieSameSite === 'none',
  sameSite: cookieSameSite,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

const sendToken = (res, user) => res.cookie(COOKIE_NAME, signToken(user.id), cookieOptions());
const clearToken = (res) => res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });

module.exports = { COOKIE_NAME, signToken, sendToken, clearToken };
