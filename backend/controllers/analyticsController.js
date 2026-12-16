const Attempt = require('../models/Attempt');
const Test = require('../models/Test');
const Question = require('../models/Question');
const User = require('../models/User');

// @desc    Get leaderboard for a test
// @route   GET /api/tests/:id/leaderboard
// @access  Private (All authenticated roles)
const getTestLeaderboard = async (req, res, next) => {
  try {
    const { id } = req.params;

    const test = await Test.findById(id).select('title durationMins marksPerQuestion status');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    const attempts = await Attempt.find({ testId: id, status: 'submitted' })
      .populate('userId', 'name email')
      .sort({ score: -1, submittedAt: 1 })
      .limit(50)
      .lean();

    const totalSubmitted = await Attempt.countDocuments({ testId: id, status: 'submitted' });

    const leaderboard = attempts.map((att, index) => {
      const durationSeconds = att.submittedAt && att.startedAt
        ? Math.round((new Date(att.submittedAt) - new Date(att.startedAt)) / 1000)
        : 0;

      // Calculate percentile: ((total - rank) / total) * 100
      const rank = index + 1;
      const candidatesBelow = attempts.filter((a) => a.score < att.score).length;
      const candidatesEqual = attempts.filter((a) => a.score === att.score).length;
      const percentile = Number(
        (((candidatesBelow + 0.5 * candidatesEqual) / (totalSubmitted || 1)) * 100).toFixed(1)
      );

      return {
        rank,
        userId: att.userId ? att.userId._id : null,
        userName: att.userId ? att.userId.name : 'Candidate',
        score: att.score,
        maxScore: att.maxScore,
        percentage: att.percentage,
        correctCount: att.correctCount,
        incorrectCount: att.incorrectCount,
        unansweredCount: att.unansweredCount,
        tabSwitches: att.tabSwitches || 0,
        timeTakenSeconds: durationSeconds,
        percentile,
        submittedAt: att.submittedAt,
      };
    });

    res.status(200).json({
      success: true,
      test: {
        _id: test._id,
        title: test.title,
      },
      totalParticipants: totalSubmitted,
      leaderboard,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student personal analytics
// @route   GET /api/analytics/student
// @access  Private (Student)
const getStudentAnalytics = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const attempts = await Attempt.find({ userId, status: 'submitted' })
      .populate('testId', 'title durationMins')
      .sort({ submittedAt: 1 })
      .lean();

    const totalTestsCompleted = attempts.length;

    if (totalTestsCompleted === 0) {
      return res.status(200).json({
        success: true,
        summary: {
          totalTestsCompleted: 0,
          averageScore: 0,
          averagePercentage: 0,
          accuracyRate: 0,
          totalCorrect: 0,
          totalQuestionsAttempted: 0,
        },
        topicPerformance: [],
        performanceHistory: [],
        recentAttempts: [],
      });
    }

    let totalScore = 0;
    let totalMaxScore = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalUnanswered = 0;

    const topicMap = {};

    attempts.forEach((att) => {
      totalScore += att.score || 0;
      totalMaxScore += att.maxScore || 0;
      totalCorrect += att.correctCount || 0;
      totalIncorrect += att.incorrectCount || 0;
      totalUnanswered += att.unansweredCount || 0;

      (att.topicStats || []).forEach((t) => {
        if (!topicMap[t.topic]) {
          topicMap[t.topic] = {
            topic: t.topic,
            total: 0,
            correct: 0,
            incorrect: 0,
            score: 0,
          };
        }
        topicMap[t.topic].total += t.total;
        topicMap[t.topic].correct += t.correct;
        topicMap[t.topic].incorrect += t.incorrect;
        topicMap[t.topic].score += t.score;
      });
    });

    const averagePercentage = totalMaxScore > 0 ? Number(((totalScore / totalMaxScore) * 100).toFixed(1)) : 0;
    const answeredTotal = totalCorrect + totalIncorrect;
    const accuracyRate = answeredTotal > 0 ? Number(((totalCorrect / answeredTotal) * 100).toFixed(1)) : 0;

    const topicPerformance = Object.values(topicMap).map((t) => ({
      topic: t.topic,
      total: t.total,
      correct: t.correct,
      incorrect: t.incorrect,
      accuracy: t.total > 0 ? Number(((t.correct / t.total) * 100).toFixed(1)) : 0,
    }));

    const performanceHistory = attempts.map((att, idx) => ({
      attemptNumber: idx + 1,
      testTitle: att.testId ? att.testId.title : `Test ${idx + 1}`,
      percentage: att.percentage,
      score: att.score,
      maxScore: att.maxScore,
      date: att.submittedAt ? new Date(att.submittedAt).toLocaleDateString() : 'N/A',
    }));

    // Last 5 attempts
    const recentAttempts = attempts.slice(-5).reverse();

    res.status(200).json({
      success: true,
      summary: {
        totalTestsCompleted,
        averageScore: Number((totalScore / totalTestsCompleted).toFixed(1)),
        averagePercentage,
        accuracyRate,
        totalCorrect,
        totalQuestionsAttempted: answeredTotal,
      },
      topicPerformance,
      performanceHistory,
      recentAttempts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get instructor platform analytics
// @route   GET /api/analytics/instructor
// @access  Private (Instructor, Admin)
const getInstructorAnalytics = async (req, res, next) => {
  try {
    const isInstructor = req.user.role === 'instructor';
    const filter = isInstructor ? { createdBy: req.user._id } : {};

    const [tests, questionsCount] = await Promise.all([
      Test.find(filter).lean(),
      Question.countDocuments(filter),
    ]);

    const testIds = tests.map((t) => t._id);

    const attempts = await Attempt.find({
      testId: { $in: testIds },
      status: 'submitted',
    }).populate('testId', 'title').lean();

    const publishedTestsCount = tests.filter((t) => t.status === 'published').length;
    const draftTestsCount = tests.filter((t) => t.status === 'draft').length;

    const totalAttempts = attempts.length;
    const totalScore = attempts.reduce((acc, a) => acc + (a.percentage || 0), 0);
    const avgScore = totalAttempts > 0 ? Number((totalScore / totalAttempts).toFixed(1)) : 0;

    // Per-test stats
    const testPerformance = tests.map((t) => {
      const tAttempts = attempts.filter((a) => a.testId && a.testId._id.toString() === t._id.toString());
      const avg = tAttempts.length > 0
        ? Number((tAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / tAttempts.length).toFixed(1))
        : 0;

      return {
        _id: t._id,
        title: t.title,
        status: t.status,
        durationMins: t.durationMins,
        attemptsCount: tAttempts.length,
        averagePercentage: avg,
      };
    });

    res.status(200).json({
      success: true,
      stats: {
        totalTests: tests.length,
        publishedTests: publishedTestsCount,
        draftTests: draftTestsCount,
        questionBankSize: questionsCount,
        totalStudentAttempts: totalAttempts,
        overallAveragePercentage: avgScore,
      },
      testPerformance,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTestLeaderboard,
  getStudentAnalytics,
  getInstructorAnalytics,
};
