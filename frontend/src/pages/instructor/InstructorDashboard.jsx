import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { analyticsApi } from '../../api/analyticsApi';
import { testApi } from '../../api/testApi';
import { showToast } from '../../features/ui/uiSlice';
import { StatsCardSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import {
  Layers,
  FileQuestion,
  Users,
  TrendingUp,
  Plus,
  UploadCloud,
  CheckCircle2,
  FileSpreadsheet,
  Eye,
  ExternalLink,
} from 'lucide-react';

const InstructorDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await analyticsApi.getInstructorAnalytics();
      setData(res.data);
    } catch (err) {
      dispatch(showToast('error', 'Failed to load instructor metrics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleTogglePublish = async (testId, currentStatus) => {
    try {
      if (currentStatus === 'published') {
        await testApi.unpublishTest(testId);
        dispatch(showToast('info', 'Test reverted to draft mode.'));
      } else {
        await testApi.publishTest(testId);
        dispatch(showToast('success', 'Test published successfully!'));
      }
      fetchAnalytics();
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Publish status toggle failed.'));
    }
  };

  const stats = data?.stats || {
    totalTests: 0,
    publishedTests: 0,
    draftTests: 0,
    questionBankSize: 0,
    totalStudentAttempts: 0,
    overallAveragePercentage: 0,
  };

  const testPerformance = data?.testPerformance || [];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Instructor Control Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage question banks, author mock examinations, and analyze student submission telemetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/instructor/import"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-colors"
          >
            <UploadCloud className="w-4 h-4 text-indigo-600" />
            <span>CSV Import</span>
          </Link>
          <Link
            to="/instructor/tests/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Test</span>
          </Link>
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
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FileQuestion className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Question Bank</p>
                <p className="text-2xl font-bold text-slate-900">{stats.questionBankSize} Questions</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Tests</p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.publishedTests} <span className="text-xs text-slate-400 font-medium">({stats.draftTests} Drafts)</span>
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Student Attempts</p>
                <p className="text-2xl font-bold text-slate-900">{stats.totalStudentAttempts}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Overall Avg Score</p>
                <p className="text-2xl font-bold text-slate-900">{stats.overallAveragePercentage}%</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tests Performance Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Author Tests & Participation Status</h2>
            <p className="text-xs text-slate-500">Live overview of student participation and average scores</p>
          </div>
          <Link
            to="/instructor/tests"
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Manage All Tests →
          </Link>
        </div>

        {testPerformance.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No tests created yet"
            description="Create your first mock test or import questions from CSV to get started."
            actionText="Create Mock Test"
            onAction={() => window.location.assign('/instructor/tests/new')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Test Title</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Attempts</th>
                  <th className="py-3 px-4">Average Score</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {testPerformance.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 max-w-xs truncate">
                      {t.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleTogglePublish(t._id, t.status)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                          t.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {t.status === 'published' ? '● Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{t.durationMins} Mins</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{t.attemptsCount}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                      {t.averagePercentage}%
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <Link
                        to={`/instructor/tests/${t._id}/attempts`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        Attempts
                      </Link>
                      <a
                        href={testApi.getExportCsvUrl(t._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                      >
                        <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                        CSV
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstructorDashboard;
