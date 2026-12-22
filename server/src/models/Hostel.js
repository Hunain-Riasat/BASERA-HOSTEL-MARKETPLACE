const mongoose = require('mongoose');

const AMENITIES = ['wifi', 'mess', 'ups', 'ac', 'laundry', 'cctv'];

const hostelSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 3, maxlength: 80 },
    area: { type: String, required: [true, 'Area is required'], trim: true, maxlength: 60, index: true },
    university: { type: String, required: [true, 'University is required'], trim: true, maxlength: 80 },
    gender: { type: String, enum: ['Boys', 'Girls', 'Job-holders'], required: true, index: true },
    rent: { type: Number, required: [true, 'Rent is required'], min: [1000, 'Rent must be at least Rs 1,000'], max: 500000 },
    walkMinutes: { type: Number, min: 0, max: 120, default: 10 },
    amenities: { type: [{ type: String, enum: AMENITIES }], default: ['wifi'] },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewsCount: { type: Number, min: 0, default: 0 },
    freeBeds: { type: Number, min: [0, 'Free beds cannot be negative'], default: 4 },
    photos: { type: [String], default: [] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);
hostelSchema.index({ name: 'text', area: 'text', university: 'text' });
hostelSchema.index({ rent: 1 });

hostelSchema.statics.AMENITIES = AMENITIES;
module.exports = mongoose.model('Hostel', hostelSchema);
