const Post = require('../models/Post');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, getPage, pageMeta, str } = require('../utils/query');
const { logActivity } = require('../services/activityService');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 9, 50);
  const filter = {};
  const q = str(req.query.search);
  if (q) { const re = new RegExp(escapeRegex(q), 'i'); filter.$or = [{ title: re }, { body: re }]; }
  if (['announcement', 'notice', 'event', 'offer'].includes(req.query.category)) filter.category = req.query.category;
  const [data, total] = await Promise.all([
    Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('author', 'fullName'),
    Post.countDocuments(filter),
  ]);
  res.json({ success: true, data, pagination: pageMeta(total, page, limit) });
});

const getOne = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'fullName');
  if (!post) throw new ApiError(404, 'Post not found');
  res.json({ success: true, data: post });
});

const create = asyncHandler(async (req, res) => {
  const { title, body, category } = req.body;
  const post = await Post.create({ title, body, category, author: req.user._id });
  await post.populate('author', 'fullName');
  await logActivity(req.user, 'post-create', `${req.user.fullName} published "${post.title}"`);
  res.status(201).json({ success: true, message: 'Post published', data: post });
});

const update = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  ['title', 'body', 'category'].forEach((k) => { if (typeof req.body[k] === 'string') post[k] = req.body[k]; });
  await post.save();
  await post.populate('author', 'fullName');
  await logActivity(req.user, 'post-update', `${req.user.fullName} edited "${post.title}"`);
  res.json({ success: true, message: 'Post updated', data: post });
});

const remove = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found');
  await logActivity(req.user, 'post-delete', `${req.user.fullName} deleted "${post.title}"`);
  res.json({ success: true, message: 'Post deleted' });
});

module.exports = { list, getOne, create, update, remove };
