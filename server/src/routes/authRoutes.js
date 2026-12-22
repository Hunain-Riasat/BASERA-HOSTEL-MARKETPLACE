const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate, rules } = require('../middleware/validators');
const { authRateLimitMax } = require('../config/env');

// Brute-force protection on every credential endpoint.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: authRateLimitMax, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in 15 minutes' },
});

router.post('/register', limiter, rules.register, validate, c.register);
router.post('/login', limiter, rules.login, validate, c.login);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.put('/profile', protect, rules.profileUpdate, validate, c.updateProfile);
router.put('/password', protect, rules.changePassword, validate, c.changePassword);
router.post('/forgot-password', limiter, rules.forgot, validate, c.forgotPassword);
router.post('/reset-password/:token', limiter, rules.reset, validate, c.resetPassword);

module.exports = router;
