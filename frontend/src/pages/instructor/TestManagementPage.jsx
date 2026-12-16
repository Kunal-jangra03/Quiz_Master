import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { testApi } from '../../api/testApi';
import { showToast } from '../../features/ui/uiSlice';
import EmptyState from '../../components/EmptyState';
import {
  Layers,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Trash2,
  Eye,
  FileSpreadsheet,
  Calendar,
} from 'lucide-react';

const TestManagementPage = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  const fetchTests = async () => {
    try {
      setLoading(true);
      const res = await testApi.getTests();
      setTests(res.data.tests || []);
    } catch (err) {
      dispatch(showToast('error', 'Failed to fetch tests.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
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
      fetchTests();
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Publish toggle failed.'));
    }
  };

  const handleDelete = async (testId) => {
    if (!window.confirm('Are you sure you want to delete this test?')) return;
    try {
      await testApi.deleteTest(testId);
      dispatch(showToast('success', 'Test deleted successfully.'));
      fetchTests();
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Delete failed.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Test Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure test sections, availability windows, negative marking, and publish state
          </p>
        </div>

        <Link
          to="/instructor/tests/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Test</span>
        </Link>
      </div>

      {/* Tests Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading tests...</div>
      ) : tests.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No tests created yet"
          description="Build your first mock exam by combining questions into sections."
          actionText="Create Mock Test"
          onAction={() => window.location.assign('/instructor/tests/new')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tests.map((test) => (
            <div
              key={test._id}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-900 leading-snug line-clamp-2">
                    {test.title}
                  </h3>
                  <button
                    onClick={() => handleTogglePublish(test._id, test.status)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                      test.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {test.status === 'published' ? '● Published' : 'Draft'}
                  </button>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {test.description || 'Comprehensive assessment exam.'}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    {test.durationMins} Mins
                  </span>
                  <span>•</span>
                  <span>{test.sections?.length || 1} Sections</span>
                  <span>•</span>
                  <span>{test.totalQuestions || 0} Questions</span>
                  <span>•</span>
                  <span className="text-rose-600">-{test.negativeMarks || 0} Neg</span>
                </div>

                {test.closesAt && (
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Closes: {new Date(test.closesAt).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/instructor/tests/${test._id}/attempts`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Student Attempts
                  </Link>

                  <a
                    href={testApi.getExportCsvUrl(test._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    Export CSV
                  </a>
                </div>

                <div className="flex items-center gap-1">
                  <Link
                    to={`/instructor/tests/${test._id}/edit`}
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
                    title="Edit test"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDelete(test._id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete test"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TestManagementPage;
