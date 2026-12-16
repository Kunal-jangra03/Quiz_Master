
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { attemptApi } from '../../api/attemptApi';

import {
  initAttemptState,
  decrementSecond,
  setRemainingSeconds,
  selectOption,
  toggleMarkForReview,
  clearQuestionAnswer,
  setCurrentSection,
  setCurrentQuestion,
  setSaveStatus,
  incrementTabSwitches,
} from '../../features/attempts/attemptSlice';

import { showToast } from '../../features/ui/uiSlice';
import Modal from '../../components/Modal';

import {
  Clock,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

const TestTakingPage = () => {
  const { id: testId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const {
    attempt,
    test,
    currentSectionIdx,
    currentQuestionIdx,
    answers,
    remainingSeconds,
    saveStatus,
    tabSwitches,
  } = useSelector((state) => state.attempt);

  const [loading, setLoading] = useState(true);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [integrityWarning, setIntegrityWarning] = useState(false);

  // Refs keep the latest values available to timers and event listeners.
  const answersRef = useRef(answers);
  const attemptRef = useRef(attempt);

  // Prevent duplicate submissions.
  const submitLockRef = useRef(false);

  // Track short tab switches during this attempt.
  const switchCountRef = useRef(tabSwitches || 0);

  answersRef.current = answers;
  attemptRef.current = attempt;

  // -----------------------------------------
  // FORMAT ANSWERS
  // -----------------------------------------

  const getFormattedAnswers = useCallback(() => {
    return Object.entries(answersRef.current).map(([qId, val]) => ({
      questionId: qId,
      selectedOptionIds: val.selectedOptionIds || [],
      markedForReview: Boolean(val.markedForReview),
    }));
  }, []);

  // -----------------------------------------
  // SUBMIT EXAM
  // -----------------------------------------

  const handleFinalSubmit = useCallback(
    async (isAuto = false, reason = '') => {
      const currentAttempt = attemptRef.current;

      if (
        !currentAttempt?._id ||
        currentAttempt.status === 'submitted' ||
        submitLockRef.current
      ) {
        return;
      }

      submitLockRef.current = true;
      setSubmitting(true);

      try {
        const formattedAnswers = getFormattedAnswers();

        await attemptApi.submitTest(currentAttempt._id, {
          answers: formattedAnswers,
        });

        dispatch(
          showToast(
            'success',
            isAuto
              ? reason || 'Exam automatically submitted!'
              : 'Test submitted and graded successfully!'
          )
        );

        navigate(`/student/result/${currentAttempt._id}`, {
          replace: true,
        });
      } catch (err) {
        // Unlock only when submission fails.
        submitLockRef.current = false;

        dispatch(
          showToast(
            'error',
            err.response?.data?.message || 'Error submitting test.'
          )
        );
      } finally {
        setSubmitting(false);
        setSubmitModalOpen(false);
      }
    },
    [dispatch, navigate, getFormattedAnswers]
  );

  // -----------------------------------------
  // SAVE ANSWERS TO SERVER
  // -----------------------------------------

  const syncAnswers = useCallback(
    async (isFinal = false) => {
      const currentAttempt = attemptRef.current;

      if (!currentAttempt?._id) return;

      const formattedAnswers = getFormattedAnswers();

      try {
        dispatch(setSaveStatus('saving'));

        const res = await attemptApi.saveAnswers(
          currentAttempt._id,
          formattedAnswers
        );

        dispatch(setSaveStatus('saved'));

        if (res.data?.remainingSeconds !== undefined && !isFinal) {
          dispatch(setRemainingSeconds(res.data.remainingSeconds));
        }
      } catch (err) {
        dispatch(setSaveStatus('error'));

        if (err.response?.data?.autoSubmitted) {
          dispatch(
            showToast(
              'warning',
              'Exam time has expired! Finalizing attempt.'
            )
          );

          await handleFinalSubmit(true, 'Exam time expired.');
        }
      }
    },
    [dispatch, getFormattedAnswers, handleFinalSubmit]
  );

  // -----------------------------------------
  // INITIALIZE OR RESUME ATTEMPT
  // -----------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadAttempt = async () => {
      try {
        setLoading(true);

        const res = await attemptApi.startTest(testId);

        if (cancelled) return;

        const {
          attempt: att,
          test: tst,
          remainingSeconds: remSec,
          autoSubmitted,
        } = res.data;

        if (autoSubmitted || att.status === 'submitted') {
          dispatch(
            showToast(
              'info',
              'This test attempt has already been submitted.'
            )
          );

          navigate(`/student/result/${att._id}`, {
            replace: true,
          });

          return;
        }

        dispatch(
          initAttemptState({
            attempt: att,
            test: tst,
            remainingSeconds: remSec,
          })
        );

        switchCountRef.current = att.tabSwitches || 0;
        submitLockRef.current = false;
      } catch (err) {
        if (cancelled) return;

        if (err.response?.status === 409) {
          dispatch(
            showToast(
              'info',
              'You have already submitted an attempt for this test.'
            )
          );

          navigate(
            `/student/result/${err.response.data.attemptId || ''}`,
            { replace: true }
          );
        } else {
          dispatch(
            showToast(
              'error',
              err.response?.data?.message || 'Failed to start exam.'
            )
          );

          navigate('/student');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadAttempt();

    return () => {
      cancelled = true;
    };
  }, [testId, dispatch, navigate]);

  // -----------------------------------------
  // COUNTDOWN TIMER
  // -----------------------------------------

  useEffect(() => {
    if (
      loading ||
      !attempt ||
      attempt.status === 'submitted' ||
      submitting
    ) {
      return;
    }

    const timer = setInterval(() => {
      dispatch(decrementSecond());
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attempt?._id, attempt?.status, submitting, dispatch]);

  // -----------------------------------------
  // AUTO-SUBMIT WHEN TIME EXPIRES
  // -----------------------------------------

  useEffect(() => {
    if (
      !loading &&
      attempt &&
      remainingSeconds !== null &&
      remainingSeconds <= 0
    ) {
      handleFinalSubmit(true, 'Time expired. Test auto-submitted!');
    }
  }, [remainingSeconds, loading, attempt?._id, handleFinalSubmit]);

  // -----------------------------------------
  // AUTOSAVE EVERY 30 SECONDS
  // -----------------------------------------

  useEffect(() => {
    if (
      loading ||
      !attempt ||
      attempt.status === 'submitted' ||
      submitting
    ) {
      return;
    }

    const autoSaveInterval = setInterval(() => {
      syncAnswers();
    }, 30000);

    return () => clearInterval(autoSaveInterval);
  }, [loading, attempt?._id, attempt?.status, submitting, syncAnswers]);

  // -----------------------------------------
  // EXAM SECURITY: TAB SWITCH DETECTION
  // -----------------------------------------

  useEffect(() => {
    if (
      loading ||
      !attempt?._id ||
      attempt.status === 'submitted'
    ) {
      return;
    }

    let hiddenAt = null;
    let awayTimer = null;

    const recordViolation = async (eventType) => {
      dispatch(incrementTabSwitches());
      setIntegrityWarning(true);

      try {
        const res = await attemptApi.logIntegrity(
          attempt._id,
          eventType,
          getFormattedAnswers()
        );

        if (res.data?.autoSubmitted) {
          dispatch(
            showToast(
              'warning',
              res.data.message || 'Exam automatically submitted due to an integrity violation.'
            )
          );
          navigate(`/student/result/${attempt._id}`, { replace: true });
          return true;
        }
      } catch (err) {
        console.error('Failed to log integrity event:', err);
        dispatch(
          showToast(
            'error',
            err.response?.data?.message || 'Could not record the tab-switch event.'
          )
        );
      }

      return false;
    };

    const handleVisibilityChange = async () => {
      // Student leaves the exam tab.
      if (document.hidden) {
        if (hiddenAt !== null) return;

        hiddenAt = Date.now();

        // Auto-submit if the student remains away for more than 3 seconds.
        awayTimer = setTimeout(async () => {
          if (!document.hidden || hiddenAt === null) return;

          hiddenAt = null;

          const autoSubmitted = await recordViolation('tab_switch_timeout');
          if (!autoSubmitted) {
            await handleFinalSubmit(
              true,
              'Exam auto-submitted: You left the exam tab for more than 3 seconds.'
            );
          }
        }, 3001);

        return;
      }

      // Student returns to the exam tab.
      if (hiddenAt === null) return;

      const awayDuration = Date.now() - hiddenAt;

      clearTimeout(awayTimer);
      hiddenAt = null;

      // More than 3 seconds away.
      if (awayDuration > 3000) {
        const autoSubmitted = await recordViolation('tab_switch_timeout');
        if (!autoSubmitted) {
          await handleFinalSubmit(
            true,
            'Exam auto-submitted: You left the exam tab for more than 3 seconds.'
          );
        }

        return;
      }

      // Short tab switch.
      switchCountRef.current += 1;

      const autoSubmitted = await recordViolation('tab_switch');
      if (!autoSubmitted && switchCountRef.current >= 3) {
        await handleFinalSubmit(
          true,
          'Exam auto-submitted: Maximum tab switches exceeded.'
        );
      }
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      clearTimeout(awayTimer);
    };
  }, [
    loading,
    attempt?._id,
    attempt?.status,
    dispatch,
    getFormattedAnswers,
    handleFinalSubmit,
    navigate,
  ]);

  // -----------------------------------------
  // LOADING SCREEN
  // -----------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-medium text-slate-300">
            Synchronizing exam engine & server timer...
          </p>
        </div>
      </div>
    );
  }

  if (!test || !attempt) return null;

  const sections = test.sections || [];

  const currentSection =
    sections[currentSectionIdx] || sections[0] || {};

  const sectionQuestions = currentSection.questions || [];

  const currentQuestion = sectionQuestions[currentQuestionIdx];

  const currentAns = currentQuestion
    ? answers[currentQuestion._id] || {
        selectedOptionIds: [],
        markedForReview: false,
      }
    : {
        selectedOptionIds: [],
        markedForReview: false,
      };

  // -----------------------------------------
  // TIMER FORMATTING
  // -----------------------------------------

  const formatTime = (totalSeconds) => {
    const safeSeconds = Math.max(0, totalSeconds || 0);
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isLowTime = remainingSeconds < 300;

  // -----------------------------------------
  // QUESTION STATISTICS
  // -----------------------------------------

  let totalAnswered = 0;
  let totalMarkedReview = 0;
  let totalQuestionCount = 0;

  sections.forEach((sec) => {
    (sec.questions || []).forEach((q) => {
      totalQuestionCount++;

      const a = answers[q._id];

      if (a?.selectedOptionIds?.length > 0) {
        totalAnswered++;
      }

      if (a?.markedForReview) {
        totalMarkedReview++;
      }
    });
  });

  const totalUnanswered = totalQuestionCount - totalAnswered;

  // -----------------------------------------
  // QUESTION NAVIGATION
  // -----------------------------------------

  const handleNext = () => {
    syncAnswers();

    if (currentQuestionIdx < sectionQuestions.length - 1) {
      dispatch(setCurrentQuestion(currentQuestionIdx + 1));
    } else if (currentSectionIdx < sections.length - 1) {
      dispatch(setCurrentSection(currentSectionIdx + 1));
      dispatch(setCurrentQuestion(0));
    }
  };

  const handlePrev = () => {
    syncAnswers();

    if (currentQuestionIdx > 0) {
      dispatch(setCurrentQuestion(currentQuestionIdx - 1));
    } else if (currentSectionIdx > 0) {
      const prevSecIdx = currentSectionIdx - 1;
      const prevSecQuestions =
        sections[prevSecIdx]?.questions || [];

      dispatch(setCurrentSection(prevSecIdx));
      dispatch(
        setCurrentQuestion(Math.max(0, prevSecQuestions.length - 1))
      );
    }
  };

  // -----------------------------------------
  // RENDER
  // -----------------------------------------

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">

      {/* Integrity Warning Banner */}
      {integrityWarning && (
        <div className="bg-amber-500 text-slate-900 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <ShieldAlert className="w-4 h-4 shrink-0 text-slate-950" />

            <span>
              Proctoring Alert: Tab switch detected! {tabSwitches} switch
              event(s) logged on the server. Please maintain active focus
              on this window.
            </span>

            <button
              onClick={() => setIntegrityWarning(false)}
              className="ml-auto underline font-semibold text-slate-950 hover:text-black"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Top Examination Control Bar */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 py-3 border-b border-slate-800 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">

          {/* Test Name & Section Pills */}
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-sm sm:text-base font-bold truncate max-w-[280px] sm:max-w-md">
                {test.title}
              </h1>

              <p className="text-[11px] text-slate-400">
                {currentSection.name} • Question {currentQuestionIdx + 1} of {sectionQuestions.length}
              </p>
            </div>

            {/* Section Tabs */}
            <div className="hidden lg:flex items-center gap-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
              {sections.map((sec, idx) => (
                <button
                  key={sec._id || idx}
                  onClick={() => {
                    syncAnswers();
                    dispatch(setCurrentSection(idx));
                    dispatch(setCurrentQuestion(0));
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    currentSectionIdx === idx
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  {sec.name}
                </button>
              ))}
            </div>
          </div>

          {/* Right Status Group */}
          <div className="flex items-center gap-3 ml-auto">

            {/* Autosave Status */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
              <span
                className={`w-2 h-2 rounded-full ${
                  saveStatus === 'saved'
                    ? 'bg-emerald-400'
                    : saveStatus === 'saving'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-rose-400'
                }`}
              ></span>

              <span className="capitalize">{saveStatus}</span>
            </div>

            {/* Live Timer */}
            <div
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono text-sm sm:text-base font-bold border transition-colors ${
                isLowTime
                  ? 'bg-rose-950/80 text-rose-300 border-rose-600 animate-pulse'
                  : 'bg-slate-800 text-indigo-300 border-slate-700'
              }`}
            >
              <Clock
                className={`w-4 h-4 ${
                  isLowTime ? 'text-rose-400' : 'text-indigo-400'
                }`}
              />

              <span>{formatTime(remainingSeconds)}</span>
            </div>

            {/* Submit Button */}
            <button
              onClick={() => {
                syncAnswers();
                setSubmitModalOpen(true);
              }}
              disabled={submitting}
              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Exam</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Examination Workspace */}
      <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 flex-1 flex flex-col lg:flex-row gap-6">

        {/* Left Side: Active Question */}
        <main className="flex-1 flex flex-col justify-between bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">

          {currentQuestion ? (
            <div className="space-y-6">

              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                    Question {currentQuestionIdx + 1}
                  </span>

                  <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
                    {currentQuestion.topic || 'General'}
                  </span>

                  <span className="text-xs text-slate-400 capitalize">
                    {currentQuestion.difficulty || 'Medium'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                    +{currentQuestion.marks || 1} Marks
                  </span>

                  {test.negativeMarks > 0 && (
                    <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                      -{test.negativeMarks} Neg
                    </span>
                  )}

                  <span className="text-slate-400 text-[11px] ml-1">
                    ({currentQuestion.type === 'multiple' ? 'Multiple Answers' : 'Single Choice'})
                  </span>
                </div>
              </div>

              {/* Question Text */}
              <div className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                {currentQuestion.text}
              </div>

              {/* Options */}
              <div className="space-y-3 pt-2">
                {(currentQuestion.options || []).map((opt) => {
                  const isSelected =
                    currentAns.selectedOptionIds.includes(opt.id);

                  const isMultiple = currentQuestion.type === 'multiple';

                  return (
                    <div
                      key={opt.id}
                      onClick={() =>
                        dispatch(
                          selectOption({
                            questionId: currentQuestion._id,
                            optionId: opt.id,
                            isMultiple,
                          })
                        )
                      }
                      className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                        isSelected
                          ? 'bg-indigo-50/80 border-indigo-600 text-indigo-950 shadow-sm ring-1 ring-indigo-500/20'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {opt.id}
                      </div>

                      <span className="text-sm font-medium leading-normal pt-0.5">
                        {opt.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-20 text-slate-400">
              No questions found in this section.
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="pt-8 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 mt-8">

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  currentQuestion &&
                  dispatch(
                    toggleMarkForReview({
                      questionId: currentQuestion._id,
                    })
                  )
                }
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                  currentAns.markedForReview
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />

                <span>
                  {currentAns.markedForReview
                    ? 'Marked for Review'
                    : 'Mark for Review'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  currentQuestion &&
                  dispatch(
                    clearQuestionAnswer({
                      questionId: currentQuestion._id,
                    })
                  )
                }
                className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Selection</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={
                  currentQuestionIdx === 0 &&
                  currentSectionIdx === 0
                }
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={
                  currentQuestionIdx === sectionQuestions.length - 1 &&
                  currentSectionIdx === sections.length - 1
                }
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1 disabled:opacity-40"
              >
                <span>Save & Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>

        {/* Right Side: Question Palette */}
        <aside className="w-full lg:w-80 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between shrink-0 space-y-6">

          <div className="space-y-5">

            {/* Palette Header */}
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Question Palette
              </h2>

              <p className="text-xs text-slate-500">
                Jump to any question instantly
              </p>
            </div>

            {/* Mobile Section Tabs */}
            <div className="lg:hidden flex gap-1 overflow-x-auto pb-1">
              {sections.map((sec, idx) => (
                <button
                  key={sec._id || idx}
                  onClick={() => {
                    syncAnswers();
                    dispatch(setCurrentSection(idx));
                    dispatch(setCurrentQuestion(0));
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
                    currentSectionIdx === idx
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {sec.name}
                </button>
              ))}
            </div>

            {/* Status Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-md bg-emerald-500 shrink-0"></span>
                <span>Answered</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-md bg-slate-200 shrink-0"></span>
                <span>Unanswered</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-md bg-amber-400 shrink-0"></span>
                <span>Marked Review</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-md bg-indigo-600 ring-2 ring-indigo-400 shrink-0"></span>
                <span>Current</span>
              </div>
            </div>

            {/* Questions Grid */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {currentSection.name}
              </span>

              <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
                {sectionQuestions.map((q, idx) => {
                  const ansState = answers[q._id];

                  const hasAnswered =
                    ansState?.selectedOptionIds?.length > 0;

                  const isMarked = ansState?.markedForReview;
                  const isCurrent = currentQuestionIdx === idx;

                  let bgClass =
                    'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200';

                  if (hasAnswered && isMarked) {
                    bgClass =
                      'bg-amber-400 text-slate-950 font-bold border-amber-500';
                  } else if (hasAnswered) {
                    bgClass =
                      'bg-emerald-500 text-white font-bold border-emerald-600';
                  } else if (isMarked) {
                    bgClass =
                      'bg-amber-200 text-amber-900 font-bold border-amber-300';
                  }

                  return (
                    <button
                      key={q._id}
                      onClick={() => {
                        syncAnswers();
                        dispatch(setCurrentQuestion(idx));
                      }}
                      className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center border transition-all ${bgClass} ${
                        isCurrent
                          ? 'ring-2 ring-indigo-600 ring-offset-2 scale-105 shadow-sm'
                          : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Palette Footer Stats */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Total Answered</span>
              <span className="font-bold text-emerald-600">
                {totalAnswered}
              </span>
            </div>

            <div className="flex justify-between text-xs text-slate-500">
              <span>Unanswered</span>
              <span className="font-bold text-slate-700">
                {totalUnanswered}
              </span>
            </div>

            <div className="flex justify-between text-xs text-slate-500">
              <span>Marked for Review</span>
              <span className="font-bold text-amber-600">
                {totalMarkedReview}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Final Submit Confirmation Modal */}
      <Modal
        isOpen={submitModalOpen}
        onClose={() => {
          if (!submitting) {
            setSubmitModalOpen(false);
          }
        }}
        title="Submit Examination"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            Are you sure you want to finish and submit your test? Once
            submitted, your answers will be graded server-side and your
            final score will be calculated.
          </p>

          <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center text-xs">
            <div className="p-2">
              <span className="text-slate-400 block mb-0.5">
                Answered
              </span>

              <span className="text-lg font-bold text-emerald-600">
                {totalAnswered}
              </span>
            </div>

            <div className="p-2 border-x border-slate-200">
              <span className="text-slate-400 block mb-0.5">
                Unanswered
              </span>

              <span className="text-lg font-bold text-slate-700">
                {totalUnanswered}
              </span>
            </div>

            <div className="p-2">
              <span className="text-slate-400 block mb-0.5">
                Review
              </span>

              <span className="text-lg font-bold text-amber-600">
                {totalMarkedReview}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => setSubmitModalOpen(false)}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Resume Test
            </button>

            <button
              onClick={() => handleFinalSubmit(false)}
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Grade Test</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TestTakingPage;
