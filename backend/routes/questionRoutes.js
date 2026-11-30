const router = require('express').Router();
const c = require('../controllers/questionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('teacher', 'admin'));
router.get('/subjects', c.subjects);
router.route('/').get(c.list).post(c.create);
router.route('/:id').put(c.update).delete(c.remove);

module.exports = router;
