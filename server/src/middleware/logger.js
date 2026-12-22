const { isTest } = require('../config/env');

// Logs method, URL, timestamp, status code, response size and duration for every request.
module.exports = (req, res, next) => {
  if (isTest && !process.env.LOG_REQUESTS) return next();
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const size = res.getHeader('content-length') || '-';
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} ${size}b ${ms.toFixed(1)}ms`);
  });
  next();
};
