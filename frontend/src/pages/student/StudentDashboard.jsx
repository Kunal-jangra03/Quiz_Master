import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { testApi } from '../../api/testApi';
import { analyticsApi } from '../../api/analyticsApi';
import { showToast } from '../../features/ui/uiSlice';
import { CardSkeleton, StatsCardSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import {
  GraduationCap,
  Clock,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  BarChart2,
  Calendar,
  Layers,
  ChevronRight,
  Eye,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';

const StudentDashboard = () => {
  const { user } = useSelector((state) => state.auth);

  const [tests, setTests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [testsRes, analyticsRes] = await Promise.all([
          testApi.getTests(),
          analyticsApi.getStudentAnalytics(),
        ]);
        setTests(testsRes.data.tests || []);
        setAnalytics(analyticsRes.data);
      } catch (err) {
        dispatch(showToast('error', 'Failed to load dashboard data.'));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [dispatch]);

  const summary = analytics?.summary || {
    totalTestsCompleted: 0,
    averagePercentage: 0,
    accuracyRate: 0,
    totalCorrect: 0,
  };

  const topicData = analytics?.topicPerformance || [];
  const historyData = analytics?.performanceHistory || [];

  return (
    <div className="space-y-8 transition-colors duration-200">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-900 dark:from-indigo-950 dark:via-slate-900 dark:to-blue-950 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg border border-indigo-800/40 dark:border-slate-800">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-semibold backdrop-blur-sm">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student Assessment Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-sm text-indigo-100 dark:text-slate-300 leading-relaxed">
            Ready to test your knowledge? Review published mock exams below with live countdown timers, strict server-side grading, and topic analytics.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
          </>
        ) : (
          <>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center gap-4 transition-colors duration-200">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Completed Tests
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {summary.totalTestsCompleted}
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center gap-4 transition-colors duration-200">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Average Score
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {summary.averagePercentage}%
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center gap-4 transition-colors duration-200">
              <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Accuracy Rate
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {summary.accuracyRate}%
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center gap-4 transition-colors duration-200">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Total Correct
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">
                  {summary.totalCorrect}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Analytics Visualizations */}
      {!loading && (topicData.length > 0 || historyData.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Topic Performance */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 transition-colors duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Topic-Wise Accuracy (%)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Your mastery across examination domains</p>
              </div>
              <BarChart2 className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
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
                    formatter={(value) => [`${value}%`, 'Accuracy']}
                    wrapperClassName="quiz-chart-tooltip"
                  />
                  <Bar dataKey="accuracy" fill="var(--app-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance Trend */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 transition-colors duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Score History Trend</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Chronological percentage across attempts</p>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--app-accent)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--app-accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="quiz-chart-grid" />
                  <XAxis dataKey="date" tick={{ className: 'quiz-chart-tick' }} />
                  <YAxis tick={{ className: 'quiz-chart-tick' }} domain={[0, 100]} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Score']}
                    wrapperClassName="quiz-chart-tooltip"
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="var(--app-accent)"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Available Published Tests Section */}
      <div id="available-tests" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Available Mock Tests</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Select an assessment to view instructions and start</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-full border border-indigo-100 dark:border-indigo-800">
            {tests.length} Published Tests
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : tests.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No published tests right now"
            description="Check back soon! Instructors regularly publish new assessments."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tests.map((test) => {
              const attempt = test.userAttempt;
              const isSubmitted = attempt?.status === 'submitted';
              const isInProgress = attempt?.status === 'in_progress';

              return (
                <div
                  key={test._id}
                  className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {test.title}
                      </h3>
                      {isSubmitted ? (
                        <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {attempt.score}/{attempt.maxScore} ({attempt.percentage}%)
                        </span>
                      ) : isInProgress ? (
                        <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 animate-pulse">
                          In Progress
                        </span>
                      ) : (
                        <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800">
                          Available
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {test.description || 'Comprehensive evaluation test designed to measure proficiency.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        {test.durationMins} Mins
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        {test.totalQuestions || 20} Questions
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        -{test.negativeMarks || 0} Neg Mark
                      </span>
                    </div>

                    {test.closesAt && (
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Closes: {new Date(test.closesAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <Link
                      to={`/student/test/${test._id}/leaderboard`}
                      className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Leaderboard
                    </Link>

                    {isSubmitted ? (
                      <Link
                        to={`/student/result/${attempt._id}`}
                        className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Full Result
                      </Link>
                    ) : isInProgress ? (
                      <Link
                        to={`/student/test/${test._id}/take`}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all"
                      >
                        Resume Attempt
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to={`/student/test/${test._id}/instructions`}
                        className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all"
                      >
                        Start Test
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Attempts History */}
      {!loading && analytics?.recentAttempts?.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 transition-colors duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Completed Attempts</h3>
            <span className="text-xs text-slate-400">Official Exam Logs</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Test Name</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Accuracy</th>
                  <th className="py-3 px-4">Date Completed</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {analytics.recentAttempts.map((att) => (
                  <tr key={att._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {att.testId?.title || 'Examination Test'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {att.score} / {att.maxScore} ({att.percentage}%)
                    </td>
                    <td className="py-3.5 px-4 text-emerald-600 dark:text-emerald-400 font-semibold">
                      {att.correctCount} Correct • {att.incorrectCount} Wrong
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {att.submittedAt ? new Date(att.submittedAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <Link
                        to={`/student/result/${att._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        Result
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
