const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    moveInDate: { type: Date, required: [true, 'Move-in date is required'] },
    stay: { type: String, enum: ['1 semester', '1 year', 'Monthly'], default: '1 semester' },
    rent: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'accepted', 'declined', 'cancelled'], default: 'pending', index: true },
  },
  { timestamps: true }
);
// A student can only have one pending request per hostel (enforced by MongoDB, not just the UI).
bookingSchema.index({ student: 1, hostel: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });
bookingSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
