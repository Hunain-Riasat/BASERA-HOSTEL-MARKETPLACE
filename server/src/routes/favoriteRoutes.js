const router = require('express').Router();
const c = require('../controllers/favoriteController');
const { protect, authorize } = require('../middleware/auth');
const { validate, id } = require('../middleware/validators');

router.use(protect, authorize('student'));
router.get('/', c.list);
router.post('/:hostelId', id('hostelId'), validate, c.toggle);

module.exports = router;
