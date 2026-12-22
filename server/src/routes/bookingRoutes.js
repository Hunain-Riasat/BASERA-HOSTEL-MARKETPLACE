const router = require('express').Router();
const c = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const { validate, rules, id } = require('../middleware/validators');

router.use(protect);
router.post('/', authorize('student'), rules.booking, validate, c.create);
router.get('/mine', authorize('student'), c.mine);
router.put('/:id/cancel', authorize('student'), id(), validate, c.cancel);
router.get('/', authorize('admin'), c.list);
router.put('/:id/status', authorize('admin'), id(), rules.bookingStatus, validate, c.decide);
router.delete('/:id', authorize('admin'), id(), validate, c.remove);

module.exports = router;
