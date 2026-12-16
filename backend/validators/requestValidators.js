const { body, validationResult } = require('express-validator');
const { ROLES, QUESTION_TYPES, DIFFICULTY_LEVELS } = require('../config/constants');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

const registerValidator = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),
  validate,
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

const questionValidator = [
  body('topic').trim().notEmpty().withMessage('Topic is required'),
  body('difficulty')
    .optional()
    .isIn(Object.values(DIFFICULTY_LEVELS))
    .withMessage(`Difficulty must be one of: ${Object.values(DIFFICULTY_LEVELS).join(', ')}`),
  body('type')
    .isIn(Object.values(QUESTION_TYPES))
    .withMessage(`Type must be one of: ${Object.values(QUESTION_TYPES).join(', ')}`),
  body('text').trim().notEmpty().withMessage('Question text is required'),
  body('options')
    .isArray({ min: 2 })
    .withMessage('A question must have at least 2 options'),
  body('options.*.id').notEmpty().withMessage('Each option must have an id'),
  body('options.*.text').trim().notEmpty().withMessage('Each option must have text'),
  body('correctOptionIds')
    .isArray({ min: 1 })
    .withMessage('At least one correct option ID is required'),
  body('marks').optional().isFloat({ min: 0.25 }).withMessage('Marks must be at least 0.25'),
  validate,
];

const testValidator = [
  body('title').trim().notEmpty().withMessage('Test title is required'),
  body('durationMins')
    .isInt({ min: 1, max: 360 })
    .withMessage('Duration must be between 1 and 360 minutes'),
  body('sections')
    .isArray({ min: 1 })
    .withMessage('A test must contain at least one section'),
  body('sections.*.name').trim().notEmpty().withMessage('Each section must have a name'),
  body('marksPerQuestion').optional().isFloat({ min: 0.25 }).withMessage('Marks per question must be at least 0.25'),
  body('negativeMarks').optional().isFloat({ min: 0 }).withMessage('Negative marks must be 0 or positive'),
  validate,
];

module.exports = {
  validate,
  registerValidator,
  loginValidator,
  questionValidator,
  testValidator,
};
