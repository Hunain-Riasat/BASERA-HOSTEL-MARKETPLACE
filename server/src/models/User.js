const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { bcryptRounds } = require('../config/env');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: [true, 'Full name is required'], trim: true, minlength: [2, 'Full name is too short'], maxlength: 80 },
    username: {
      type: String, required: [true, 'Username is required'], unique: true, lowercase: true, trim: true,
      match: [/^[a-z0-9_.]{3,30}$/, 'Username must be 3-30 characters: letters, numbers, dot or underscore'],
    },
    email: {
      type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'],
    },
    password: { type: String, required: [true, 'Password is required'], minlength: [8, 'Password must be at least 8 characters'], select: false },
    role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    profile: {
      phone: { type: String, trim: true, match: [/^(03\d{9})?$/, 'Phone must look like 03001234567'], default: '' },
      university: { type: String, trim: true, maxlength: 80, default: '' },
      city: { type: String, trim: true, maxlength: 60, default: '' },
      gender: { type: String, enum: ['', 'Male', 'Female', 'Other'], default: '' },
      bio: { type: String, trim: true, maxlength: 300, default: '' },
    },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hostel' }],
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    lastLogin: Date,
  },
  { timestamps: true }
);

userSchema.index({ fullName: 'text', email: 'text', username: 'text' });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, bcryptRounds);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password; delete ret.passwordResetToken; delete ret.passwordResetExpires; delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
