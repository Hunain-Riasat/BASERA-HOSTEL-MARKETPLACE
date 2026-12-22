const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPage = (q, def = 10, max = 100) => {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(max, Math.max(1, parseInt(q.limit, 10) || def));
  return { page, limit, skip: (page - 1) * limit };
};

const pageMeta = (total, page, limit) => ({ page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });

// Always coerce query values to strings so objects like ?q[$ne]=x can never reach MongoDB.
const str = (v) => (typeof v === 'string' ? v.trim() : '');

module.exports = { escapeRegex, getPage, pageMeta, str };
