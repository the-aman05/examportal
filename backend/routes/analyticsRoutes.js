const router = require('express').Router();
const c = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/exam/:examId', protect, authorize('teacher', 'admin'), c.examAnalytics);

module.exports = router;
