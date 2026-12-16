const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');
const attemptController = require('../controllers/attemptController');
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');
const { attemptLimiter } = require('../middleware/rateLimiter');
const { testValidator } = require('../validators/requestValidators');

router.use(protect);

// Tests listing and detail
router.get('/', testController.getTests);
router.get('/:id/leaderboard', analyticsController.getTestLeaderboard);
router.get('/:id', testController.getTestById);

// Start test (Student only)
router.post('/:id/start', authorize('student'), attemptLimiter, attemptController.startTest);

// Instructor / Admin management routes
router.post('/', authorize('instructor', 'admin'), testValidator, testController.createTest);
router.put('/:id', authorize('instructor', 'admin'), testController.updateTest);
router.delete('/:id', authorize('instructor', 'admin'), testController.deleteTest);
router.patch('/:id/publish', authorize('instructor', 'admin'), testController.publishTest);
router.patch('/:id/unpublish', authorize('instructor', 'admin'), testController.unpublishTest);
router.get('/:id/attempts', authorize('instructor', 'admin'), testController.getTestAttempts);
router.get('/:id/export.csv', authorize('instructor', 'admin'), testController.exportTestAttempts);

module.exports = router;
