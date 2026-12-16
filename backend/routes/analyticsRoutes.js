const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/student', authorize('student'), analyticsController.getStudentAnalytics);
router.get('/instructor', authorize('instructor', 'admin'), analyticsController.getInstructorAnalytics);

module.exports = router;
