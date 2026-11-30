const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/stats', c.stats);
router.route('/users').get(c.listUsers).post(c.createUser);
router.route('/users/:id').patch(c.updateUser).delete(c.deleteUser);

module.exports = router;
