import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { attemptApi } from '../../api/attemptApi';
import { showToast } from '../../features/ui/uiSlice';
import {
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Download,
  ArrowLeft,
  BarChart3,
  Calendar,
  Clock,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const ResultsPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();

  const [resultData, setResultData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'correct' | 'incorrect' | 'unanswered'

  useEffect(() => {
    const fetchResult = async () => {
      try {
        setLoading(true);
        const res = await attemptApi.getAttemptResult(id);
        setResultData(res.data);
      } catch (err) {
        dispatch(showToast('error', err.response?.data?.message || 'Failed to load test results.'));
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [id, dispatch]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold text-slate-600">Retrieving official test results and analysis...</p>
        </div>
      </div>
    );
  }

  if (!resultData) return null;

  const { attempt, test, review = [], rank, percentile, totalAttempts } = resultData;

  const topicChartData = (attempt.topicStats || []).map((t) => ({
    topic: t.topic,
    accuracy: t.accuracy,
    correct: t.correct,
    total: t.total,
  }));

  const filteredReview = review.filter((q) => {
    const studentAns = q.studentAnswer;
    if (activeFilter === 'correct') return studentAns.isCorrect;
    if (activeFilter === 'incorrect') return !studentAns.isCorrect && !studentAns.isUnanswered;
    if (activeFilter === 'unanswered') return studentAns.isUnanswered;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-4">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/student"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <a
          href={attemptApi.getScorecardDownloadUrl(attempt._id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
        >
          <Download className="w-4 h-4" />
          Download PDF Scorecard
        </a>
      </div>

      {/* Hero Score Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
              Exam Complete • Graded Server-Side
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1.5">
              {test.title}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Submitted on {new Date(attempt.submittedAt).toLocaleDateString()} at{' '}
              {new Date(attempt.submittedAt).toLocaleTimeString()}
            </p>
          </div>

          <div className="text-right sm:text-right">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Percentage Score
            </span>
            <span className="text-4xl sm:text-5xl font-black text-indigo-600 tracking-tight">
              {attempt.percentage}%
            </span>
          </div>
        </div>

        {/* 4 Performance Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider block">
              Total Score
            </span>
            <span className="text-2xl font-black text-indigo-700 mt-1 block">
              {attempt.score} <span className="text-xs text-indigo-500 font-medium">/ {attempt.maxScore}</span>
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider block">
              Correct Answers
            </span>
            <span className="text-2xl font-black text-emerald-700 mt-1 block">
              {attempt.correctCount}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-100">
            <span className="text-xs font-bold text-rose-900 uppercase tracking-wider block">
              Incorrect Answers
            </span>
            <span className="text-2xl font-black text-rose-700 mt-1 block">
              {attempt.incorrectCount}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Rank & Percentile
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              #{rank || 1} <span className="text-xs text-slate-500 font-medium">({percentile || 0}th)</span>
            </span>
          </div>
        </div>

        {/* Anti-cheat footnote */}
        <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Integrity Status: {attempt.tabSwitches || 0} tab switch(es) recorded during this session. Attempt verification token: <code>{attempt._id}</code>.
          </span>
        </div>
      </div>

      {/* Topic Accuracy Breakdown Chart */}
      {topicChartData.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Topic-Wise Accuracy Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Your precision across tested knowledge areas</p>
            </div>
            <BarChart3 className="w-5 h-5 text-emerald-500" />
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} className="quiz-chart-grid" />
                <XAxis
                  dataKey="topic"
                  tick={{ className: 'quiz-chart-tick' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ className: 'quiz-chart-tick' }} domain={[0, 100]} />
                <Tooltip
                  formatter={(val, name, item) => [`${val}% (${item.payload.correct}/${item.payload.total})`, 'Accuracy']}
                  wrapperClassName="quiz-chart-tooltip"
                />
                <Bar dataKey="accuracy" fill="var(--app-accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Comprehensive Answer Review with Explanations */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Answer Review & Explanations</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Detailed step-by-step solutions unlocked after submission
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                activeFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({review.length})
            </button>
            <button
              onClick={() => setActiveFilter('correct')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                activeFilter === 'correct' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Correct ({attempt.correctCount})
            </button>
            <button
              onClick={() => setActiveFilter('incorrect')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                activeFilter === 'incorrect' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Wrong ({attempt.incorrectCount})
            </button>
            <button
              onClick={() => setActiveFilter('unanswered')}
              className={`px-3 py-1 rounded-lg transition-colors ${
                activeFilter === 'unanswered' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unanswered ({attempt.unansweredCount})
            </button>
          </div>
        </div>

        {/* Questions Accordion / List */}
        <div className="space-y-6">
          {filteredReview.map((q, idx) => {
            const studentAns = q.studentAnswer;
            const isCorrect = studentAns.isCorrect;
            const isUnanswered = studentAns.isUnanswered;

            return (
              <div
                key={q._id}
                className={`p-6 rounded-2xl border transition-all ${
                  isCorrect
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : isUnanswered
                    ? 'border-slate-200 bg-slate-50/40'
                    : 'border-rose-200 bg-rose-50/20'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800">
                      Q{idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{q.topic}</span>
                  </div>

                  <div>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Correct (+{q.marks})
                      </span>
                    ) : isUnanswered ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-200 px-2.5 py-1 rounded-full">
                        <HelpCircle className="w-3.5 h-3.5" /> Unanswered (0)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full border border-rose-200">
                        <XCircle className="w-3.5 h-3.5" /> Incorrect (-{test.negativeMarks || 0})
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                <p className="text-base font-semibold text-slate-900 mb-4">{q.text}</p>

                {/* Options List */}
                <div className="space-y-2 mb-4">
                  {(q.options || []).map((opt) => {
                    const isCandidateChoice = studentAns.selectedOptionIds.includes(opt.id);
                    const isCorrectOption = (q.correctOptionIds || []).includes(opt.id);

                    let optBg = 'bg-white border-slate-200 text-slate-700';
                    if (isCorrectOption) {
                      optBg = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold ring-1 ring-emerald-500/20';
                    } else if (isCandidateChoice && !isCorrectOption) {
                      optBg = 'bg-rose-50 border-rose-500 text-rose-950 font-semibold ring-1 ring-rose-500/20';
                    }

                    return (
                      <div
                        key={opt.id}
                        className={`flex items-center justify-between p-3 rounded-xl border text-sm ${optBg}`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs ${
                              isCorrectOption
                                ? 'bg-emerald-600 text-white'
                                : isCandidateChoice
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span>{opt.text}</span>
                        </div>

                        <div className="text-xs font-semibold">
                          {isCandidateChoice && isCorrectOption && (
                            <span className="text-emerald-700">Your Selection (Correct)</span>
                          )}
                          {isCandidateChoice && !isCorrectOption && (
                            <span className="text-rose-700">Your Selection (Wrong)</span>
                          )}
                          {!isCandidateChoice && isCorrectOption && (
                            <span className="text-emerald-700">Correct Answer</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Box */}
                {q.explanation && (
                  <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                      Explanation & Working
                    </p>
                    <p className="leading-relaxed">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
