const router = require('express').Router();
const c = require('../controllers/examController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', c.list);
router.post('/', authorize('teacher', 'admin'), c.create);
router
  .route('/:id')
  .get(authorize('teacher', 'admin'), c.get)
  .put(authorize('teacher', 'admin'), c.update)
  .delete(authorize('teacher', 'admin'), c.remove);

module.exports = router;
