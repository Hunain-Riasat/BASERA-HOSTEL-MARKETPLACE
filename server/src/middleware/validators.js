const { body, param, query, validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after a chain of validators and turns failures into a consistent 400 response.
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, errors[0].message, errors));
};

const id = (name = 'id') => param(name).isMongoId().withMessage('Invalid id');
const text = (field, min, max, label = field) =>
  body(field).isString().withMessage(`${label} is required`).bail().trim()
    .isLength({ min, max }).withMessage(`${label} must be ${min}-${max} characters`);
const optText = (field, max, label = field) =>
  body(field).optional({ values: 'falsy' }).isString().withMessage(`${label} must be text`).bail().trim()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);

const email = () => body('email').isString().withMessage('Email is required').bail().trim().toLowerCase().isEmail().withMessage('Enter a valid email address');
const username = () => body('username').isString().withMessage('Username is required').bail().trim().toLowerCase()
  .matches(/^[a-z0-9_.]{3,30}$/).withMessage('Username must be 3-30 characters: letters, numbers, dot or underscore');
const password = (field = 'password') => body(field).isString().withMessage('Password is required').bail()
  .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/).withMessage('Password must contain a letter').matches(/\d/).withMessage('Password must contain a number');
const phone = () => body('profile.phone').optional({ values: 'falsy' }).isString().bail()
  .customSanitizer((v) => v.replace(/[\s-]/g, '')).matches(/^03\d{9}$/).withMessage('Phone must look like 03001234567');

const profileRules = [
  optText('profile.university', 80, 'University'),
  optText('profile.city', 60, 'City'),
  optText('profile.bio', 300, 'Bio'),
  body('profile.gender').optional({ values: 'falsy' }).isIn(['Male', 'Female', 'Other']).withMessage('Invalid gender'),
  phone(),
];

const rules = {
  register: [text('fullName', 2, 80, 'Full name'), username(), email(), password(), ...profileRules],
  login: [
    body('identifier').isString().withMessage('Email or username is required').bail().trim().notEmpty().withMessage('Email or username is required'),
    body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required'),
  ],
  forgot: [body('identifier').isString().withMessage('Email or username is required').bail().trim().notEmpty().withMessage('Email or username is required')],
  reset: [param('token').isHexadecimal().isLength({ min: 40, max: 64 }).withMessage('Invalid reset link'), password()],
  changePassword: [body('currentPassword').isString().notEmpty().withMessage('Current password is required'), password('newPassword')],
  profileUpdate: [
    body('fullName').optional().isString().bail().trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
    body('username').optional().isString().bail().trim().toLowerCase().matches(/^[a-z0-9_.]{3,30}$/).withMessage('Username must be 3-30 characters: letters, numbers, dot or underscore'),
    body('email').optional().isString().bail().trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
    ...profileRules,
  ],
  studentCreate: [text('fullName', 2, 80, 'Full name'), username(), email(), password(), ...profileRules],
  post: [
    text('title', 3, 120, 'Title'), text('body', 10, 5000, 'Content'),
    body('category').optional().isIn(['announcement', 'notice', 'event', 'offer']).withMessage('Invalid category'),
  ],
  postUpdate: [
    body('title').optional().isString().bail().trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
    body('body').optional().isString().bail().trim().isLength({ min: 10, max: 5000 }).withMessage('Content must be 10-5000 characters'),
    body('category').optional().isIn(['announcement', 'notice', 'event', 'offer']).withMessage('Invalid category'),
  ],
  hostel: [
    text('name', 3, 80, 'Name'), text('area', 2, 60, 'Area'), text('university', 2, 80, 'University'),
    body('gender').isIn(['Boys', 'Girls', 'Job-holders']).withMessage('Choose Boys, Girls or Job-holders'),
    body('rent').isInt({ min: 1000, max: 500000 }).withMessage('Rent must be between Rs 1,000 and Rs 500,000').toInt(),
    body('freeBeds').optional().isInt({ min: 0, max: 500 }).withMessage('Free beds must be 0-500').toInt(),
    body('walkMinutes').optional().isInt({ min: 0, max: 120 }).withMessage('Walk time must be 0-120 minutes').toInt(),
    body('amenities').optional().isArray({ max: 12 }).withMessage('Amenities must be a list'),
    body('amenities.*').optional().isIn(['wifi', 'mess', 'ups', 'ac', 'laundry', 'cctv']).withMessage('Unknown amenity'),
    body('photos').optional().isArray({ max: 8 }).withMessage('At most 8 photos'),
    body('photos.*').optional().isURL({ protocols: ['https'], require_protocol: true }).withMessage('Photos must be https links'),
    optText('description', 1000, 'Description'),
  ],
  booking: [
    body('hostelId').isMongoId().withMessage('Invalid hostel'),
    body('moveInDate').isISO8601().withMessage('Choose a move-in date').bail().custom((v) => {
      const d = new Date(v); const today = new Date(); today.setHours(0, 0, 0, 0);
      if (d < today) throw new Error('Move-in date cannot be in the past');
      return true;
    }),
    body('stay').optional().isIn(['1 semester', '1 year', 'Monthly']).withMessage('Invalid stay length'),
  ],
  bookingStatus: [body('status').isIn(['accepted', 'declined']).withMessage('Status must be accepted or declined')],
  role: [body('role').isIn(['student', 'admin']).withMessage('Role must be student or admin')],
  status: [body('status').isIn(['active', 'inactive']).withMessage('Status must be active or inactive')],
};

module.exports = { validate, rules, id, query };
