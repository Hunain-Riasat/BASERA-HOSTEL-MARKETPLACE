const Activity = require('../models/Activity');

// Activity logging must never break the request that triggered it.
const logActivity = async (actor, type, message) => {
  try { await Activity.create({ actor: actor?._id || actor, type, message }); } catch (e) { /* ignore */ }
};

module.exports = { logActivity };
