const router = require('express').Router();

router.get('/health', (req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));
router.use('/auth', require('./authRoutes'));
router.use('/students', require('./studentRoutes'));
router.use('/posts', require('./postRoutes'));
router.use('/hostels', require('./hostelRoutes'));
router.use('/bookings', require('./bookingRoutes'));
router.use('/favorites', require('./favoriteRoutes'));
router.use('/admin', require('./adminRoutes'));

module.exports = router;
