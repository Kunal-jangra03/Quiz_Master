const ROLES = {
  STUDENT: 'student',
  INSTRUCTOR: 'instructor',
  ADMIN: 'admin',
};

const QUESTION_TYPES = {
  SINGLE: 'single',
  MULTIPLE: 'multiple',
};

const DIFFICULTY_LEVELS = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
};

const TEST_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
};

const ATTEMPT_STATUS = {
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
};

module.exports = {
  ROLES,
  QUESTION_TYPES,
  DIFFICULTY_LEVELS,
  TEST_STATUS,
  ATTEMPT_STATUS,
};
