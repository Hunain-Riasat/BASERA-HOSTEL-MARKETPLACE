const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validate, rules, id } = require('../middleware/validators');

router.use(protect, authorize('admin'));
router.get('/dashboard', c.dashboard);
router.get('/users', c.users);
router.put('/users/:id/role', id(), rules.role, validate, c.setRole);
router.put('/users/:id/status', id(), rules.status, validate, c.setStatus);
router.delete('/users/:id', id(), validate, c.removeUser);

module.exports = router;
