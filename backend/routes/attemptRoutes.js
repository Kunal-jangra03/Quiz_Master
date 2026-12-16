const express = require('express');
const router = express.Router();
const attemptController = require('../controllers/attemptController');
const { protect, authorize } = require('../middleware/auth');
const { attemptLimiter } = require('../middleware/rateLimiter');

router.use(protect);

// Student in-test actions
router.get('/active/:testId', authorize('student'), attemptController.getActiveAttempt);
router.put('/:id/answers', authorize('student'), attemptController.saveAnswers);
router.post('/:id/integrity', authorize('student'), attemptController.logIntegrityEvent);
router.post('/:id/submit', authorize('student'), attemptLimiter, attemptController.submitTest);

// Results & Scorecards (Access controlled per attempt ownership in controller)
router.get('/:id/result', attemptController.getAttemptResult);
router.get('/:id/scorecard.pdf', attemptController.downloadScorecard);

module.exports = router;
