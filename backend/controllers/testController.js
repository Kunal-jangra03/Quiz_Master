const Test = require('../models/Test');
const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const { exportAttemptsToCsv } = require('../services/csvService');

// @desc    Get all tests (filtered by role and status)
// @route   GET /api/tests
// @access  Private (All authenticated roles)
const getTests = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (req.user.role === 'student') {
      // Students only see published tests
      query.status = 'published';
    } else if (req.user.role === 'instructor') {
      // Instructors see their own tests
      query.createdBy = req.user._id;
      if (status) query.status = status;
    } else if (req.user.role === 'admin') {
      // Admin sees everything
      if (status) query.status = status;
    }

    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const tests = await Test.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    // If student, attach attempt status for each test
    let testsData = tests.map((t) => t.toJSON());
    if (req.user.role === 'student') {
      const studentAttempts = await Attempt.find({
        userId: req.user._id,
        testId: { $in: tests.map((t) => t._id) },
      }).lean();

      const attemptMap = new Map();
      studentAttempts.forEach((att) => {
        attemptMap.set(att.testId.toString(), att);
      });

      testsData = testsData.map((test) => {
        const att = attemptMap.get(test._id.toString());
        return {
          ...test,
          userAttempt: att
            ? {
                _id: att._id,
                status: att.status,
                score: att.score,
                maxScore: att.maxScore,
                percentage: att.percentage,
                submittedAt: att.submittedAt,
                startedAt: att.startedAt,
                endsAt: att.endsAt,
              }
            : null,
        };
      });
    }

    res.status(200).json({
      success: true,
      count: testsData.length,
      tests: testsData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single test by ID
// @route   GET /api/tests/:id
// @access  Private
const getTestById = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate({
        path: 'sections.questionIds',
        select: req.user.role === 'student' ? '-correctOptionIds -explanation' : '',
      });

    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    // Authorization checks
    if (req.user.role === 'instructor' && test.createdBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this test' });
    }

    if (req.user.role === 'student' && test.status !== 'published') {
      return res.status(403).json({ success: false, message: 'This test is currently not published' });
    }

    // Attach student attempt if student
    let userAttempt = null;
    if (req.user.role === 'student') {
      userAttempt = await Attempt.findOne({ testId: test._id, userId: req.user._id }).lean();
    }

    res.status(200).json({
      success: true,
      test,
      userAttempt: userAttempt
        ? {
            _id: userAttempt._id,
            status: userAttempt.status,
            score: userAttempt.score,
            maxScore: userAttempt.maxScore,
            percentage: userAttempt.percentage,
            submittedAt: userAttempt.submittedAt,
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new test
// @route   POST /api/tests
// @access  Private (Instructor, Admin)
const createTest = async (req, res, next) => {
  try {
    const {
      title,
      description,
      durationMins,
      sections,
      marksPerQuestion,
      negativeMarks,
      shuffle,
      opensAt,
      closesAt,
    } = req.body;

    const test = await Test.create({
      title,
      description,
      durationMins,
      sections: sections && sections.length ? sections : [{ name: 'General', questionIds: [] }],
      marksPerQuestion: marksPerQuestion || 1,
      negativeMarks: negativeMarks || 0,
      shuffle: Boolean(shuffle),
      opensAt: opensAt || null,
      closesAt: closesAt || null,
      status: 'draft',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Test created successfully as draft',
      test,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update test
// @route   PUT /api/tests/:id
// @access  Private (Instructor, Admin)
const updateTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this test' });
    }

    // Check if test already has attempts
    const attemptsCount = await Attempt.countDocuments({ testId: test._id });
    if (attemptsCount > 0 && req.body.sections) {
      return res.status(400).json({
        success: false,
        message: 'Cannot modify questions/sections of a test that students have already started or submitted.',
      });
    }

    const {
      title,
      description,
      durationMins,
      sections,
      marksPerQuestion,
      negativeMarks,
      shuffle,
      opensAt,
      closesAt,
    } = req.body;

    if (title) test.title = title;
    if (description !== undefined) test.description = description;
    if (durationMins) test.durationMins = durationMins;
    if (sections) test.sections = sections;
    if (marksPerQuestion !== undefined) test.marksPerQuestion = marksPerQuestion;
    if (negativeMarks !== undefined) test.negativeMarks = negativeMarks;
    if (shuffle !== undefined) test.shuffle = shuffle;
    if (opensAt !== undefined) test.opensAt = opensAt ? new Date(opensAt) : null;
    if (closesAt !== undefined) test.closesAt = closesAt ? new Date(closesAt) : null;

    await test.save();

    res.status(200).json({
      success: true,
      message: 'Test updated successfully',
      test,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete test
// @route   DELETE /api/tests/:id
// @access  Private (Instructor, Admin)
const deleteTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this test' });
    }

    const attemptsCount = await Attempt.countDocuments({ testId: test._id });
    if (attemptsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete test because it has recorded student attempts. You can unpublish it instead.',
      });
    }

    await test.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Test deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish test
// @route   PATCH /api/tests/:id/publish
// @access  Private (Instructor, Admin)
const publishTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to publish this test' });
    }

    // Ensure test has at least 1 question
    const totalQuestions = (test.sections || []).reduce(
      (sum, s) => sum + (s.questionIds ? s.questionIds.length : 0),
      0
    );

    if (totalQuestions === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot publish a test with 0 questions. Please add questions before publishing.',
      });
    }

    test.status = 'published';
    await test.save();

    res.status(200).json({
      success: true,
      message: 'Test published successfully and is now accessible to students',
      test,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Unpublish test
// @route   PATCH /api/tests/:id/unpublish
// @access  Private (Instructor, Admin)
const unpublishTest = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to unpublish this test' });
    }

    test.status = 'draft';
    await test.save();

    res.status(200).json({
      success: true,
      message: 'Test reverted to draft mode',
      test,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student attempts for a test
// @route   GET /api/tests/:id/attempts
// @access  Private (Instructor, Admin)
const getTestAttempts = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view attempts for this test' });
    }

    const attempts = await Attempt.find({ testId: test._id })
      .populate('userId', 'name email')
      .sort({ score: -1, submittedAt: 1 });

    res.status(200).json({
      success: true,
      count: attempts.length,
      attempts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export test attempts as CSV
// @route   GET /api/tests/:id/export.csv
// @access  Private (Instructor, Admin)
const exportTestAttempts = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    if (req.user.role === 'instructor' && test.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to export attempts for this test' });
    }

    const attempts = await Attempt.find({ testId: test._id })
      .populate('userId', 'name email')
      .sort({ score: -1 });

    const csvData = exportAttemptsToCsv(attempts);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${test.title.replace(/[^a-zA-Z0-9]/g, '_')}_attempts.csv"`
    );
    res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTests,
  getTestById,
  createTest,
  updateTest,
  deleteTest,
  publishTest,
  unpublishTest,
  getTestAttempts,
  exportTestAttempts,
};
