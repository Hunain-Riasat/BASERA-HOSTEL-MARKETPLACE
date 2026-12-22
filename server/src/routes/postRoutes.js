const router = require('express').Router();
const c = require('../controllers/postController');
const { protect, authorize } = require('../middleware/auth');
const { validate, rules, id } = require('../middleware/validators');

router.use(protect);
router.get('/', c.list);
router.get('/:id', id(), validate, c.getOne);
router.post('/', authorize('admin'), rules.post, validate, c.create);
router.put('/:id', authorize('admin'), id(), rules.postUpdate, validate, c.update);
router.delete('/:id', authorize('admin'), id(), validate, c.remove);

module.exports = router;
