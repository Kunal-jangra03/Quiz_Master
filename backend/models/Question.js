const mongoose = require('mongoose');
const { QUESTION_TYPES, DIFFICULTY_LEVELS } = require('../config/constants');

const optionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: Object.values(DIFFICULTY_LEVELS),
      default: DIFFICULTY_LEVELS.MEDIUM,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(QUESTION_TYPES),
      default: QUESTION_TYPES.SINGLE,
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    options: {
      type: [optionSchema],
      validate: {
        validator: function (opts) {
          return Array.isArray(opts) && opts.length >= 2;
        },
        message: 'A question must have at least 2 options',
      },
    },
    correctOptionIds: {
      type: [String],
      required: [true, 'At least one correct option ID is required'],
      validate: {
        validator: function (ids) {
          return Array.isArray(ids) && ids.length >= 1;
        },
        message: 'At least one correct option must be specified',
      },
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
    marks: {
      type: Number,
      default: 1,
      min: [0.25, 'Marks must be at least 0.25'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Method to sanitize question for student taking the test (CRITICAL SECURITY: Strips answer key & explanation)
questionSchema.methods.toStudentView = function () {
  return {
    _id: this._id,
    topic: this.topic,
    difficulty: this.difficulty,
    type: this.type,
    text: this.text,
    options: this.options,
    marks: this.marks,
  };
};

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;
