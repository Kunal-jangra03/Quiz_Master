const Attempt = require('../models/Attempt');
const Test = require('../models/Test');
const Question = require('../models/Question');
const User = require('../models/User');
const { gradeAttempt, calculateRankAndPercentile } = require('../services/gradingService');
const { generateScorecardPDF } = require('../services/pdfService');

// Helper to sanitize test questions for student taking the test
const sanitizeTestForStudent = (testDoc) => {
  const sanitizedSections = (testDoc.sections || []).map((sec) => ({
    _id: sec._id,
    name: sec.name,
    questions: (sec.questionIds || []).map((q) => {
      if (!q || typeof q !== 'object') return q;
      return {
        _id: q._id,
        topic: q.topic,
        difficulty: q.difficulty,
        type: q.type,
        text: q.text,
        options: q.options,
        marks: q.marks,
      };
    }),
  }));

  return {
    _id: testDoc._id,
    title: testDoc.title,
    description: testDoc.description,
    durationMins: testDoc.durationMins,
    marksPerQuestion: testDoc.marksPerQuestion,
    negativeMarks: testDoc.negativeMarks,
    shuffle: testDoc.shuffle,
    sections: sanitizedSections,
  };
};

// @desc    Start or resume a test attempt
// @route   POST /api/tests/:id/start
// @access  Private (Student)
const startTest = async (req, res, next) => {
  try {
    const testId = req.params.id;
    const userId = req.user._id;

    const test = await Test.findById(testId).populate('sections.questionIds');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (test.status !== 'published') {
      return res.status(403).json({ success: false, message: 'This test is not published' });
    }

    const now = new Date();

    // Check availability window
    if (test.opensAt && now < new Date(test.opensAt)) {
      return res.status(403).json({
        success: false,
        message: `This test is scheduled to open on ${new Date(test.opensAt).toLocaleString()}`,
      });
    }

    if (test.closesAt && now > new Date(test.closesAt)) {
      return res.status(403).json({
        success: false,
        message: 'This test availability window has ended. No new attempts are permitted.',
      });
    }

    // Check if an attempt already exists
    let attempt = await Attempt.findOne({ testId, userId });

    if (attempt) {
      // If already submitted, prevent duplicate attempt
      if (attempt.status === 'submitted') {
        return res.status(409).json({
          success: false,
          message: 'You have already submitted an attempt for this test. Only one attempt is permitted.',
          attemptId: attempt._id,
        });
      }

      // If in progress, check if server deadline has passed
      if (now.getTime() > new Date(attempt.endsAt).getTime() + 10000) {
        // Auto-finalize expired attempt
        await finalizeAttempt(attempt, test);
        return res.status(200).json({
          success: true,
          message: 'Your test time had expired and the attempt has been finalized.',
          attempt,
          autoSubmitted: true,
        });
      }

      // Resume existing in-progress attempt
      const remainingSeconds = Math.max(
        0,
        Math.floor((new Date(attempt.endsAt).getTime() - now.getTime()) / 1000)
      );

      return res.status(200).json({
        success: true,
        message: 'Resuming active test attempt',
        attempt,
        test: sanitizeTestForStudent(test),
        remainingSeconds,
        serverTime: now.toISOString(),
      });
    }

    // Create a new attempt
    const startedAt = now;
    const durationMs = test.durationMins * 60 * 1000;
    let endsAt = new Date(startedAt.getTime() + durationMs);

    // If test closesAt is earlier than duration endsAt, cap endsAt
    if (test.closesAt && new Date(test.closesAt) < endsAt) {
      endsAt = new Date(test.closesAt);
    }

    attempt = await Attempt.create({
      testId,
      userId,
      startedAt,
      endsAt,
      answers: [],
      status: 'in_progress',
    });

    const remainingSeconds = Math.max(
      0,
      Math.floor((endsAt.getTime() - startedAt.getTime()) / 1000)
    );

    res.status(201).json({
      success: true,
      message: 'Test started successfully',
      attempt,
      test: sanitizeTestForStudent(test),
      remainingSeconds,
      serverTime: now.toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get active attempt for a test
// @route   GET /api/attempts/active/:testId
// @access  Private (Student)
const getActiveAttempt = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const userId = req.user._id;

    const attempt = await Attempt.findOne({ testId, userId });
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'No active attempt found for this test' });
    }

    const test = await Test.findById(testId).populate('sections.questionIds');
    const now = new Date();

    if (attempt.status === 'in_progress' && now.getTime() > new Date(attempt.endsAt).getTime() + 10000) {
      await finalizeAttempt(attempt, test);
      return res.status(200).json({
        success: true,
        message: 'Test time expired. Attempt has been finalized.',
        attempt,
        autoSubmitted: true,
      });
    }

    const remainingSeconds =
      attempt.status === 'in_progress'
        ? Math.max(0, Math.floor((new Date(attempt.endsAt).getTime() - now.getTime()) / 1000))
        : 0;

    res.status(200).json({
      success: true,
      attempt,
      test: sanitizeTestForStudent(test),
      remainingSeconds,
      serverTime: now.toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/Autosave answers
// @route   PUT /api/attempts/:id/answers
// @access  Private (Student)
const saveAnswers = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id);
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Attempt not found' });
    }

    if (attempt.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this attempt' });
    }

    if (attempt.status === 'submitted') {
      return res.status(400).json({ success: false, message: 'Cannot save answers on an already submitted test' });
    }

    const now = new Date();
    // Allow 15-second network grace period
    if (now.getTime() > new Date(attempt.endsAt).getTime() + 15000) {
      const test = await Test.findById(attempt.testId).populate('sections.questionIds');
      await finalizeAttempt(attempt, test);
      return res.status(400).json({
        success: false,
        message: 'Exam time has expired. The test has been automatically submitted.',
        autoSubmitted: true,
      });
    }

    const { answers } = req.body;
    if (Array.isArray(answers)) {
      attempt.answers = answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionIds: Array.isArray(a.selectedOptionIds) ? a.selectedOptionIds : [],
        markedForReview: Boolean(a.markedForReview),
        answeredAt: new Date(),
      }));
    }

    await attempt.save();

    const remainingSeconds = Math.max(
      0,
      Math.floor((new Date(attempt.endsAt).getTime() - now.getTime()) / 1000)
    );

    res.status(200).json({
      success: true,
      message: 'Answers saved successfully',
      savedAt: now.toISOString(),
      remainingSeconds,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Log integrity event (tab switch, visibility change)
// @route   POST /api/attempts/:id/integrity
// @access  Private (Student)
const logIntegrityEvent = async (req, res, next) => {
  try {
    const reason = req.body.reason === 'tab_switch_timeout'
      ? 'tab_switch_timeout'
      : 'tab_switch';

    const update = {
      $inc: { tabSwitches: 1 },
      $push: {
        tabSwitchEvents: {
          timestamp: new Date(),
          reason,
        },
      },
    };

    if (Array.isArray(req.body.answers)) {
      update.$set = {
        answers: req.body.answers.map((answer) => ({
          questionId: answer.questionId,
          selectedOptionIds: Array.isArray(answer.selectedOptionIds)
            ? answer.selectedOptionIds
            : [],
          markedForReview: Boolean(answer.markedForReview),
          answeredAt: new Date(),
        })),
      };
    }

    // The status condition prevents an integrity request from reopening or
    // overwriting an attempt that was submitted by another request.
    const attempt = await Attempt.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
        status: 'in_progress',
      },
      update,
      { new: true, runValidators: true }
    );

    if (!attempt) {
      const existingAttempt = await Attempt.findById(req.params.id);
      if (!existingAttempt) {
        return res.status(404).json({ success: false, message: 'Attempt not found' });
      }
      if (existingAttempt.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      return res.status(200).json({
        success: true,
        message: 'Attempt already closed',
        autoSubmitted: existingAttempt.status === 'submitted',
        attempt: existingAttempt,
      });
    }

    const shortSwitchCount = attempt.tabSwitchEvents.filter(
      (event) => event.reason === 'tab_switch'
    ).length;
    const shouldAutoSubmit =
      reason === 'tab_switch_timeout' || shortSwitchCount >= 3;

    if (shouldAutoSubmit) {
      const test = await Test.findById(attempt.testId).populate('sections.questionIds');
      if (!test) {
        return res.status(404).json({ success: false, message: 'Associated test not found' });
      }

      await finalizeAttempt(attempt, test);

      return res.status(200).json({
        success: true,
        message: reason === 'tab_switch_timeout'
          ? 'Attempt automatically submitted because the exam tab was inactive for too long.'
          : 'Attempt automatically submitted after the maximum number of tab switches.',
        autoSubmitted: true,
        attempt,
        tabSwitches: attempt.tabSwitches,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Integrity event logged',
      autoSubmitted: false,
      tabSwitches: attempt.tabSwitches,
    });
  } catch (error) {
    next(error);
  }
};

// Internal helper to finalize and grade attempt
const finalizeAttempt = async (attempt, test) => {
  // Collect all question IDs from test sections
  const questionIds = [];
  (test.sections || []).forEach((sec) => {
    (sec.questionIds || []).forEach((q) => {
      const qId = q._id ? q._id : q;
      questionIds.push(qId);
    });
  });

  const fullQuestions = await Question.find({ _id: { $in: questionIds } });

  const gradeResult = gradeAttempt(attempt.answers, fullQuestions, test.negativeMarks);
  const submittedAt = new Date();

  // Atomically claim the attempt to prevent overlapping requests from grading twice.
  const finalizedAttempt = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        status: 'submitted',
        score: gradeResult.score,
        maxScore: gradeResult.maxScore,
        percentage: gradeResult.percentage,
        correctCount: gradeResult.correctCount,
        incorrectCount: gradeResult.incorrectCount,
        unansweredCount: gradeResult.unansweredCount,
        topicStats: gradeResult.topicStats,
        submittedAt,
        answers: attempt.answers,
      },
    },
    { new: true, runValidators: true }
  );

  if (finalizedAttempt) {
    attempt.overwrite(finalizedAttempt.toObject());
  } else {
    const existingAttempt = await Attempt.findById(attempt._id);
    if (existingAttempt) attempt.overwrite(existingAttempt.toObject());
  }

  return gradeResult;
};

// @desc    Submit test attempt
// @route   POST /api/attempts/:id/submit
// @access  Private (Student)
const submitTest = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id);
    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Attempt not found' });
    }

    if (attempt.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to submit this attempt' });
    }

    const test = await Test.findById(attempt.testId).populate('sections.questionIds');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Associated test not found' });
    }

    // If already submitted, return current result
    if (attempt.status === 'submitted') {
      const stats = await calculateRankAndPercentile(test._id, attempt._id);
      return res.status(200).json({
        success: true,
        message: 'This attempt was already submitted',
        attempt,
        ...stats,
      });
    }

    // Save final answers if included in submit payload
    if (Array.isArray(req.body.answers)) {
      attempt.answers = req.body.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionIds: Array.isArray(a.selectedOptionIds) ? a.selectedOptionIds : [],
        markedForReview: Boolean(a.markedForReview),
        answeredAt: new Date(),
      }));
    }

    await finalizeAttempt(attempt, test);
    const stats = await calculateRankAndPercentile(test._id, attempt._id);

    res.status(200).json({
      success: true,
      message: 'Test submitted and graded successfully',
      attempt,
      ...stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get result of attempt (with questions, explanations, review, rank & percentile)
// @route   GET /api/attempts/:id/result
// @access  Private (Student who took test, Instructor who created test, or Admin)
const getAttemptResult = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('testId');

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Attempt not found' });
    }

    const test = attempt.testId;

    // Authorization check
    const isStudentOwner = req.user.role === 'student' && attempt.userId._id.toString() === req.user._id.toString();
    const isInstructorOwner = req.user.role === 'instructor' && test && test.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isInstructorOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this test result',
      });
    }

    // If still in progress and student
    if (attempt.status === 'in_progress') {
      const now = new Date();
      if (now.getTime() > new Date(attempt.endsAt).getTime() + 10000) {
        await finalizeAttempt(attempt, test);
      } else {
        return res.status(400).json({
          success: false,
          message: 'This attempt is currently in progress. Complete and submit the test to view results.',
        });
      }
    }

    // Build question-by-question review
    const questionIds = [];
    (test.sections || []).forEach((sec) => {
      (sec.questionIds || []).forEach((qId) => questionIds.push(qId));
    });

    const fullQuestions = await Question.find({ _id: { $in: questionIds } }).lean();
    const qMap = new Map();
    fullQuestions.forEach((q) => qMap.set(q._id.toString(), q));

    const answerMap = new Map();
    (attempt.answers || []).forEach((a) => {
      answerMap.set(a.questionId.toString(), a);
    });

    const review = fullQuestions.map((q) => {
      const studentAns = answerMap.get(q._id.toString());
      const selectedOptionIds = studentAns ? studentAns.selectedOptionIds || [] : [];
      const markedForReview = studentAns ? Boolean(studentAns.markedForReview) : false;

      const isUnanswered = selectedOptionIds.length === 0;
      const correctSet = new Set((q.correctOptionIds || []).map((id) => String(id).trim()));
      const selectedSet = new Set(selectedOptionIds.map((id) => String(id).trim()));

      let isCorrect = false;
      if (!isUnanswered) {
        if (q.type === 'multiple') {
          isCorrect =
            correctSet.size === selectedSet.size &&
            [...correctSet].every((id) => selectedSet.has(id));
        } else {
          isCorrect = selectedOptionIds.length === 1 && correctSet.has(String(selectedOptionIds[0]).trim());
        }
      }

      return {
        _id: q._id,
        topic: q.topic,
        difficulty: q.difficulty,
        type: q.type,
        text: q.text,
        options: q.options,
        correctOptionIds: q.correctOptionIds,
        explanation: q.explanation,
        marks: q.marks,
        studentAnswer: {
          selectedOptionIds,
          markedForReview,
          isCorrect,
          isUnanswered,
        },
      };
    });

    const stats = await calculateRankAndPercentile(test._id, attempt._id);

    res.status(200).json({
      success: true,
      attempt,
      test: {
        _id: test._id,
        title: test.title,
        description: test.description,
        durationMins: test.durationMins,
        negativeMarks: test.negativeMarks,
      },
      review,
      ...stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download PDF scorecard
// @route   GET /api/attempts/:id/scorecard.pdf
// @access  Private (Student who took test, Instructor, or Admin)
const downloadScorecard = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('testId');

    if (!attempt) {
      return res.status(404).json({ success: false, message: 'Attempt not found' });
    }

    const test = attempt.testId;

    const isStudentOwner = req.user.role === 'student' && attempt.userId._id.toString() === req.user._id.toString();
    const isInstructorOwner = req.user.role === 'instructor' && test && test.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isInstructorOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized to download this scorecard' });
    }

    if (attempt.status !== 'submitted') {
      return res.status(400).json({ success: false, message: 'Attempt must be submitted to generate scorecard' });
    }

    const stats = await calculateRankAndPercentile(test._id, attempt._id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Scorecard_${test.title.replace(/[^a-zA-Z0-9]/g, '_')}_${attempt.userId.name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf"`
    );

    generateScorecardPDF(
      {
        attempt,
        user: attempt.userId,
        test,
        rank: stats.rank,
        percentile: stats.percentile,
      },
      res
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  startTest,
  getActiveAttempt,
  saveAnswers,
  logIntegrityEvent,
  submitTest,
  getAttemptResult,
  downloadScorecard,
};
