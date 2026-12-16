const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

/**
 * Grade student answers against database questions
 * @param {Array} userAnswers - [{ questionId, selectedOptionIds, markedForReview }]
 * @param {Array} questions - Mongoose question documents with correctOptionIds & marks
 * @param {Number} testNegativeMarks - Negative mark penalty per wrong answer
 * @returns {Object} grading result with score, breakdown, and topicStats
 */
const gradeAttempt = (userAnswers, questions, testNegativeMarks = 0) => {
  const answerMap = new Map();
  (userAnswers || []).forEach((ans) => {
    answerMap.set(ans.questionId.toString(), ans.selectedOptionIds || []);
  });

  let totalScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const topicAggregation = {};

  const gradedAnswers = questions.map((q) => {
    const qIdStr = q._id.toString();
    const selected = answerMap.get(qIdStr) || [];
    const questionMarks = Number(q.marks) || 1;
    maxPossibleScore += questionMarks;

    const topic = q.topic || 'General';
    if (!topicAggregation[topic]) {
      topicAggregation[topic] = {
        topic,
        total: 0,
        correct: 0,
        incorrect: 0,
        unanswered: 0,
        score: 0,
        maxScore: 0,
      };
    }
    topicAggregation[topic].total += 1;
    topicAggregation[topic].maxScore += questionMarks;

    let isCorrect = false;
    let isUnanswered = selected.length === 0;
    let earnedMarks = 0;

    if (isUnanswered) {
      unansweredCount++;
      topicAggregation[topic].unanswered += 1;
      earnedMarks = 0;
    } else {
      const correctSet = new Set((q.correctOptionIds || []).map((id) => String(id).trim()));
      const selectedSet = new Set(selected.map((id) => String(id).trim()));

      if (q.type === 'multiple') {
        // Multi-choice: all correct options must be selected and no incorrect ones
        isCorrect =
          correctSet.size === selectedSet.size &&
          [...correctSet].every((id) => selectedSet.has(id));
      } else {
        // Single-choice: exactly 1 selected matching the correct option
        isCorrect =
          selected.length === 1 && correctSet.has(String(selected[0]).trim());
      }

      if (isCorrect) {
        correctCount++;
        earnedMarks = questionMarks;
        totalScore += earnedMarks;
        topicAggregation[topic].correct += 1;
        topicAggregation[topic].score += earnedMarks;
      } else {
        incorrectCount++;
        const penalty = Number(testNegativeMarks) || 0;
        earnedMarks = -penalty;
        totalScore += earnedMarks;
        topicAggregation[topic].incorrect += 1;
        topicAggregation[topic].score += earnedMarks;
      }
    }

    return {
      questionId: q._id,
      selectedOptionIds: selected,
      isCorrect,
      isUnanswered,
      earnedMarks,
      maxMarks: questionMarks,
    };
  });

  // Calculate topic accuracy percentages
  const topicStats = Object.values(topicAggregation).map((t) => ({
    topic: t.topic,
    total: t.total,
    correct: t.correct,
    incorrect: t.incorrect,
    unanswered: t.unanswered,
    score: Number(t.score.toFixed(2)),
    accuracy: t.total > 0 ? Number(((t.correct / t.total) * 100).toFixed(1)) : 0,
  }));

  const percentage =
    maxPossibleScore > 0
      ? Number(((Math.max(0, totalScore) / maxPossibleScore) * 100).toFixed(2))
      : 0;

  return {
    score: Number(totalScore.toFixed(2)),
    maxScore: Number(maxPossibleScore.toFixed(2)),
    percentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    topicStats,
    gradedAnswers,
  };
};

/**
 * Calculate rank and percentile for a completed attempt among all submitted attempts
 * @param {ObjectId} testId
 * @param {ObjectId} attemptId
 * @returns {Object} { rank, totalAttempts, percentile }
 */
const calculateRankAndPercentile = async (testId, attemptId) => {
  const allAttempts = await Attempt.find({
    testId,
    status: 'submitted',
  })
    .sort({ score: -1, submittedAt: 1 })
    .select('_id score userId submittedAt')
    .lean();

  const total = allAttempts.length;
  if (total === 0) {
    return { rank: 1, totalAttempts: 1, percentile: 100 };
  }

  const currentAttemptIndex = allAttempts.findIndex(
    (att) => att._id.toString() === attemptId.toString()
  );

  if (currentAttemptIndex === -1) {
    return { rank: total, totalAttempts: total, percentile: 0 };
  }

  const rank = currentAttemptIndex + 1;
  const currentScore = allAttempts[currentAttemptIndex].score;

  // Count candidates scoring strictly less than this candidate
  const candidatesBelow = allAttempts.filter((att) => att.score < currentScore).length;
  const candidatesEqual = allAttempts.filter((att) => att.score === currentScore).length;

  // Standard percentile formula: ((Below + 0.5 * Equal) / Total) * 100
  const percentile = Number(
    (((candidatesBelow + 0.5 * candidatesEqual) / total) * 100).toFixed(1)
  );

  return {
    rank,
    totalAttempts: total,
    percentile: Math.min(100, Math.max(0, percentile)),
  };
};

module.exports = {
  gradeAttempt,
  calculateRankAndPercentile,
};
