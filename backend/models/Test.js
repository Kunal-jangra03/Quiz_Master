const mongoose = require('mongoose');
const { TEST_STATUS } = require('../config/constants');

const sectionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'General',
    },
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
  },
  { _id: true }
);

const testSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Test title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    durationMins: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [360, 'Duration cannot exceed 360 minutes'],
    },
    sections: {
      type: [sectionSchema],
      default: () => [{ name: 'General', questionIds: [] }],
      validate: {
        validator: function (secs) {
          return Array.isArray(secs) && secs.length >= 1;
        },
        message: 'A test must have at least one section',
      },
    },
    marksPerQuestion: {
      type: Number,
      default: 1,
      min: 0.25,
    },
    negativeMarks: {
      type: Number,
      default: 0,
      min: [0, 'Negative marks cannot be negative'],
    },
    shuffle: {
      type: Boolean,
      default: false,
    },
    opensAt: {
      type: Date,
      default: null,
    },
    closesAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(TEST_STATUS),
      default: TEST_STATUS.DRAFT,
      index: true,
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

// Virtual property to get total question count
testSchema.virtual('totalQuestions').get(function () {
  if (!this.sections) return 0;
  return this.sections.reduce((acc, sec) => acc + (sec.questionIds ? sec.questionIds.length : 0), 0);
});

testSchema.set('toJSON', { virtuals: true });
testSchema.set('toObject', { virtuals: true });

const Test = mongoose.model('Test', testSchema);

module.exports = Test;
