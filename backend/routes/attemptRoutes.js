const router = require('express').Router();
const c = require('../controllers/attemptController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/start/:examId', authorize('student'), c.start);
router.get('/mine', authorize('student'), c.mine);
router.post('/:id/submit', authorize('student'), c.submit);
router.get('/:id', c.result);

module.exports = router;
