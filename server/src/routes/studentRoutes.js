const router = require('express').Router();
const c = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');
const { validate, rules, id } = require('../middleware/validators');

router.use(protect);
router.get('/', authorize('admin'), c.list);
router.post('/', authorize('admin'), rules.studentCreate, validate, c.create);
router.get('/:id', id(), validate, c.getOne);                                  // admin: any, student: self (checked in controller)
router.put('/:id', id(), rules.profileUpdate, validate, c.update);              // admin: any, student: self
router.delete('/:id', authorize('admin'), id(), validate, c.remove);

module.exports = router;
