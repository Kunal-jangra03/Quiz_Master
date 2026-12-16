const { parse } = require('csv-parse/sync');
const { Parser } = require('json2csv');
const { QUESTION_TYPES, DIFFICULTY_LEVELS } = require('../config/constants');

/**
 * Parses and validates CSV question rows
 * @param {Buffer|String} csvBuffer
 * @param {ObjectId} userId
 * @returns {Object} { validQuestions: [], errors: [], totalRows: Number }
 */
const parseQuestionsCSV = (csvBuffer, userId) => {
  let records;
  try {
    records = parse(csvBuffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch (err) {
    return {
      success: false,
      errors: [{ row: 0, column: 'file', message: `CSV Parsing error: ${err.message}` }],
      validQuestions: [],
      totalRows: 0,
    };
  }

  const errors = [];
  const validQuestions = [];

  records.forEach((row, index) => {
    const rowNum = index + 2; // +1 for 1-based index, +1 for header row
    const rowErrors = [];

    // Topic check
    const topic = (row.topic || row.Topic || '').trim();
    if (!topic) {
      rowErrors.push('Topic is required');
    }

    // Difficulty check
    const difficultyRaw = (row.difficulty || row.Difficulty || 'medium').trim().toLowerCase();
    const validDifficulties = Object.values(DIFFICULTY_LEVELS);
    if (!validDifficulties.includes(difficultyRaw)) {
      rowErrors.push(`Difficulty must be one of: ${validDifficulties.join(', ')}`);
    }

    // Type check
    const typeRaw = (row.type || row.Type || 'single').trim().toLowerCase();
    const validTypes = Object.values(QUESTION_TYPES);
    if (!validTypes.includes(typeRaw)) {
      rowErrors.push(`Type must be one of: ${validTypes.join(', ')}`);
    }

    // Text check
    const text = (row.text || row.Text || row.question || row.Question || '').trim();
    if (!text) {
      rowErrors.push('Question text is required');
    }

    // Options check
    const options = [];
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach((key) => {
      const optVal = row[`option${key}`] || row[`Option${key}`] || row[key];
      if (optVal && String(optVal).trim()) {
        options.push({
          id: key,
          text: String(optVal).trim(),
        });
      }
    });

    if (options.length < 2) {
      rowErrors.push('At least two options (e.g. optionA, optionB) are required');
    }

    // Correct Option IDs check
    const correctRaw = (
      row.correctOptionIds ||
      row.correct ||
      row.Correct ||
      row.answer ||
      row.Answer ||
      ''
    ).trim();

    if (!correctRaw) {
      rowErrors.push('Correct option ID(s) is required (e.g., A or A,B)');
    }

    const availableOptionIds = new Set(options.map((o) => o.id));
    const correctOptionIds = correctRaw
      .split(',')
      .map((id) => id.trim().toUpperCase())
      .filter(Boolean);

    if (correctOptionIds.length === 0) {
      rowErrors.push('At least one valid correct option ID must be provided');
    }

    correctOptionIds.forEach((id) => {
      if (!availableOptionIds.has(id)) {
        rowErrors.push(`Correct option '${id}' does not match any provided options`);
      }
    });

    if (typeRaw === 'single' && correctOptionIds.length > 1) {
      rowErrors.push('Single-choice question cannot have multiple correct options');
    }

    // Marks check
    const marksRaw = row.marks || row.Marks || '1';
    const marks = parseFloat(marksRaw);
    if (isNaN(marks) || marks <= 0) {
      rowErrors.push('Marks must be a positive number');
    }

    const explanation = (row.explanation || row.Explanation || '').trim();

    if (rowErrors.length > 0) {
      errors.push({
        row: rowNum,
        question: text.substring(0, 50) || 'Unknown question',
        reasons: rowErrors,
      });
    } else {
      validQuestions.push({
        topic,
        difficulty: difficultyRaw,
        type: typeRaw,
        text,
        options,
        correctOptionIds,
        explanation,
        marks,
        createdBy: userId,
      });
    }
  });

  return {
    success: errors.length === 0,
    validQuestions,
    errors,
    totalRows: records.length,
  };
};

/**
 * Returns sample CSV template string
 */
const getSampleCSV = () => {
  return `topic,difficulty,type,text,optionA,optionB,optionC,optionD,correctOptionIds,marks,explanation
Algorithms,easy,single,"What is the time complexity of binary search on a sorted array?",O(n),O(log n),O(n^2),O(1),B,1,"Binary search divides the search space in half at each step."
Data Structures,medium,multiple,"Which of the following data structures can be used to implement a Priority Queue?",Binary Heap,Fibonacci Heap,FIFO Queue,Stack,A,B,2,"Binary Heap and Fibonacci Heap both support priority queue operations efficiently."
Web Development,easy,single,"Which HTTP method is idempotent and used to retrieve resources?",POST,DELETE,GET,PATCH,C,1,"GET requests are safe and idempotent by HTTP specification."
Database Systems,hard,single,"Which isolation level prevents phantom reads?",Read Uncommitted,Read Committed,Repeatable Read,Serializable,D,2,"Serializable isolation guarantees complete transaction isolation without phantoms."`;
};

/**
 * Converts test attempt documents into CSV export
 */
const exportAttemptsToCsv = (attempts) => {
  const fields = [
    { label: 'Student Name', value: 'userId.name' },
    { label: 'Student Email', value: 'userId.email' },
    { label: 'Score', value: 'score' },
    { label: 'Max Score', value: 'maxScore' },
    { label: 'Percentage', value: 'percentage' },
    { label: 'Correct Answers', value: 'correctCount' },
    { label: 'Incorrect Answers', value: 'incorrectCount' },
    { label: 'Unanswered', value: 'unansweredCount' },
    { label: 'Tab Switches', value: 'tabSwitches' },
    { label: 'Started At', value: 'startedAt' },
    { label: 'Submitted At', value: 'submittedAt' },
    { label: 'Status', value: 'status' },
  ];

  const json2csvParser = new Parser({ fields });
  return json2csvParser.parse(attempts);
};

module.exports = {
  parseQuestionsCSV,
  getSampleCSV,
  exportAttemptsToCsv,
};
