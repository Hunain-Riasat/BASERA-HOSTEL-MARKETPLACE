const router = require('express').Router();
const c = require('../controllers/hostelController');
const { protect, authorize } = require('../middleware/auth');
const { validate, rules, id } = require('../middleware/validators');

router.get('/', c.list);
router.get('/:id', id(), validate, c.getOne);
router.post('/', protect, authorize('admin'), rules.hostel, validate, c.create);
router.put('/:id', protect, authorize('admin'), id(), rules.hostel, validate, c.update);
router.delete('/:id', protect, authorize('admin'), id(), validate, c.remove);

module.exports = router;
