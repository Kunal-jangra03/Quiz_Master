const Question = require('../models/Question');
const Test = require('../models/Test');
const { parseQuestionsCSV, getSampleCSV } = require('../services/csvService');

// @desc    Get questions (paginated, filtered, instructor ownership)
// @route   GET /api/questions
// @access  Private (Instructor, Admin)
const getQuestions = async (req, res, next) => {
  try {
    const { topic, difficulty, type, search, page = 1, limit = 20 } = req.query;

    const query = {};

    // Instructors manage only their own questions. Admins see all.
    if (req.user.role === 'instructor') {
      query.createdBy = req.user._id;
    }

    if (topic) {
      query.topic = topic;
    }

    if (difficulty) {
      query.difficulty = difficulty;
    }

    if (type) {
      query.type = type;
    }

    if (search) {
      query.$or = [
        { text: { $regex: search, $options: 'i' } },
        { topic: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [questions, total, topics] = await Promise.all([
      Question.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Question.countDocuments(query),
      Question.distinct('topic', req.user.role === 'instructor' ? { createdBy: req.user._id } : {}),
    ]);

    res.status(200).json({
      success: true,
      questions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
      topics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single question by ID
// @route   GET /api/questions/:id
// @access  Private (Instructor, Admin)
const getQuestionById = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    if (req.user.role === 'instructor' && question.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this question' });
    }

    res.status(200).json({ success: true, question });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new question
// @route   POST /api/questions
// @access  Private (Instructor, Admin)
const createQuestion = async (req, res, next) => {
  try {
    const { topic, difficulty, type, text, options, correctOptionIds, explanation, marks } = req.body;

    // Validate that all correctOptionIds exist in options
    const optionIds = new Set((options || []).map((o) => o.id));
    const invalidIds = (correctOptionIds || []).filter((id) => !optionIds.has(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Correct option ID(s) [${invalidIds.join(', ')}] do not exist in options list`,
      });
    }

    const question = await Question.create({
      topic,
      difficulty,
      type,
      text,
      options,
      correctOptionIds,
      explanation,
      marks: marks || 1,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Question created successfully',
      question,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a question
// @route   PUT /api/questions/:id
// @access  Private (Instructor, Admin)
const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    if (req.user.role === 'instructor' && question.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this question' });
    }

    const { topic, difficulty, type, text, options, correctOptionIds, explanation, marks } = req.body;

    if (options && correctOptionIds) {
      const optionIds = new Set(options.map((o) => o.id));
      const invalidIds = correctOptionIds.filter((id) => !optionIds.has(id));
      if (invalidIds.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Correct option ID(s) [${invalidIds.join(', ')}] do not exist in options list`,
        });
      }
    }

    question.topic = topic || question.topic;
    question.difficulty = difficulty || question.difficulty;
    question.type = type || question.type;
    question.text = text || question.text;
    if (options) question.options = options;
    if (correctOptionIds) question.correctOptionIds = correctOptionIds;
    if (explanation !== undefined) question.explanation = explanation;
    if (marks !== undefined) question.marks = marks;

    await question.save();

    res.status(200).json({
      success: true,
      message: 'Question updated successfully',
      question,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a question
// @route   DELETE /api/questions/:id
// @access  Private (Instructor, Admin)
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    if (req.user.role === 'instructor' && question.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this question' });
    }

    // Check if question is linked in any test
    const testWithQuestion = await Test.findOne({ 'sections.questionIds': question._id });
    if (testWithQuestion) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete question because it is referenced in test "${testWithQuestion.title}"`,
      });
    }

    await question.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Question deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Import questions via CSV
// @route   POST /api/questions/import
// @access  Private (Instructor, Admin)
const importQuestions = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'No CSV file uploaded. Please provide a valid CSV file.',
      });
    }

    const { preview } = req.query; // If preview=true, only validate and preview

    const result = parseQuestionsCSV(req.file.buffer, req.user._id);

    if (result.errors.length > 0) {
      return res.status(422).json({
        success: false,
        message: `Validation failed for ${result.errors.length} row(s) in CSV. No questions imported.`,
        errors: result.errors,
        totalRows: result.totalRows,
      });
    }

    if (preview === 'true') {
      return res.status(200).json({
        success: true,
        message: `CSV valid! Found ${result.validQuestions.length} valid questions ready for import.`,
        previewQuestions: result.validQuestions.slice(0, 5),
        totalCount: result.validQuestions.length,
      });
    }

    // Insert all valid questions
    const inserted = await Question.insertMany(result.validQuestions);

    res.status(201).json({
      success: true,
      message: `Successfully imported ${inserted.length} questions into your question bank.`,
      count: inserted.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download sample CSV question template
// @route   GET /api/questions/sample-csv
// @access  Private (Instructor, Admin)
const getSampleCSVTemplate = (req, res) => {
  const csvContent = getSampleCSV();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="sample_questions.csv"');
  res.status(200).send(csvContent);
};

module.exports = {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
  getSampleCSVTemplate,
};
