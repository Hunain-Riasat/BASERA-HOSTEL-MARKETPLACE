const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: [3, 'Title is too short'], maxlength: 120 },
    body: { type: String, required: [true, 'Content is required'], trim: true, minlength: [10, 'Content is too short'], maxlength: 5000 },
    category: { type: String, enum: ['announcement', 'notice', 'event', 'offer'], default: 'announcement', index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
postSchema.index({ title: 'text', body: 'text' });
postSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
