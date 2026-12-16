import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  attempt: null,
  test: null,
  currentSectionIdx: 0,
  currentQuestionIdx: 0,
  answers: {}, // Map of questionId -> { selectedOptionIds: [], markedForReview: false }
  remainingSeconds: 0,
  saveStatus: 'saved', // 'idle' | 'saving' | 'saved' | 'error'
  lastSavedAt: null,
  tabSwitches: 0,
  autoSubmitted: false,
};

const attemptSlice = createSlice({
  name: 'attempt',
  initialState,
  reducers: {
    initAttemptState: (state, action) => {
      const { attempt, test, remainingSeconds } = action.payload;
      state.attempt = attempt;
      state.test = test;
      state.remainingSeconds = remainingSeconds;
      state.currentSectionIdx = 0;
      state.currentQuestionIdx = 0;
      state.saveStatus = 'saved';
      state.tabSwitches = attempt.tabSwitches || 0;
      state.autoSubmitted = false;

      // Populate answers dictionary from existing attempt answers
      const answersMap = {};
      (attempt.answers || []).forEach((ans) => {
        answersMap[ans.questionId] = {
          selectedOptionIds: ans.selectedOptionIds || [],
          markedForReview: Boolean(ans.markedForReview),
        };
      });
      state.answers = answersMap;
    },

    setRemainingSeconds: (state, action) => {
      state.remainingSeconds = Math.max(0, action.payload);
    },

    decrementSecond: (state) => {
      if (state.remainingSeconds > 0) {
        state.remainingSeconds -= 1;
      }
    },

    selectOption: (state, action) => {
      const { questionId, optionId, isMultiple } = action.payload;
      const current = state.answers[questionId] || { selectedOptionIds: [], markedForReview: false };

      let nextSelected;
      if (isMultiple) {
        if (current.selectedOptionIds.includes(optionId)) {
          nextSelected = current.selectedOptionIds.filter((id) => id !== optionId);
        } else {
          nextSelected = [...current.selectedOptionIds, optionId];
        }
      } else {
        // Single choice: toggle or replace
        nextSelected = [optionId];
      }

      state.answers[questionId] = {
        ...current,
        selectedOptionIds: nextSelected,
      };
      state.saveStatus = 'idle';
    },

    toggleMarkForReview: (state, action) => {
      const { questionId } = action.payload;
      const current = state.answers[questionId] || { selectedOptionIds: [], markedForReview: false };
      state.answers[questionId] = {
        ...current,
        markedForReview: !current.markedForReview,
      };
      state.saveStatus = 'idle';
    },

    clearQuestionAnswer: (state, action) => {
      const { questionId } = action.payload;
      const current = state.answers[questionId] || { selectedOptionIds: [], markedForReview: false };
      state.answers[questionId] = {
        ...current,
        selectedOptionIds: [],
      };
      state.saveStatus = 'idle';
    },

    setCurrentSection: (state, action) => {
      state.currentSectionIdx = action.payload;
      state.currentQuestionIdx = 0;
    },

    setCurrentQuestion: (state, action) => {
      state.currentQuestionIdx = action.payload;
    },

    setSaveStatus: (state, action) => {
      state.saveStatus = action.payload;
      if (action.payload === 'saved') {
        state.lastSavedAt = new Date().toISOString();
      }
    },

    incrementTabSwitches: (state) => {
      state.tabSwitches += 1;
    },

    setAutoSubmitted: (state, action) => {
      state.autoSubmitted = action.payload;
    },

    resetAttemptState: () => initialState,
  },
});

export const {
  initAttemptState,
  setRemainingSeconds,
  decrementSecond,
  selectOption,
  toggleMarkForReview,
  clearQuestionAnswer,
  setCurrentSection,
  setCurrentQuestion,
  setSaveStatus,
  incrementTabSwitches,
  setAutoSubmitted,
  resetAttemptState,
} = attemptSlice.actions;

export default attemptSlice.reducer;
