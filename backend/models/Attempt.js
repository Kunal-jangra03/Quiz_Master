const mongoose = require('mongoose');
const { ATTEMPT_STATUS } = require('../config/constants');

const answerItemSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOptionIds: {
      type: [String],
      default: [],
    },
    markedForReview: {
      type: Boolean,
      default: false,
    },
    answeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const topicStatSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    total: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    incorrect: { type: Number, default: 0 },
    unanswered: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
  },
  { _id: false }
);

const tabSwitchEventSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    reason: { type: String, default: 'visibility_change' },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endsAt: {
      type: Date,
      required: true,
    },
    answers: {
      type: [answerItemSchema],
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(ATTEMPT_STATUS),
      default: ATTEMPT_STATUS.IN_PROGRESS,
      index: true,
    },
    score: {
      type: Number,
      default: 0,
    },
    maxScore: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    incorrectCount: {
      type: Number,
      default: 0,
    },
    unansweredCount: {
      type: Number,
      default: 0,
    },
    topicStats: {
      type: [topicStatSchema],
      default: [],
    },
    tabSwitches: {
      type: Number,
      default: 0,
    },
    tabSwitchEvents: {
      type: [tabSwitchEventSchema],
      default: [],
    },
    submittedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring one attempt per student per test
attemptSchema.index({ testId: 1, userId: 1 }, { unique: true });

const Attempt = mongoose.model('Attempt', attemptSchema);

module.exports = Attempt;
