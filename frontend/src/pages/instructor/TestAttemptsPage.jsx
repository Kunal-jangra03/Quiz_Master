import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { testApi } from '../../api/testApi';
import { showToast } from '../../features/ui/uiSlice';
import EmptyState from '../../components/EmptyState';
import {
  ArrowLeft,
  Users,
  FileSpreadsheet,
  Eye,
  ShieldAlert,
  Clock,
  Calendar,
} from 'lucide-react';

const TestAttemptsPage = () => {
  const { id: testId } = useParams();
  const dispatch = useDispatch();

  const [test, setTest] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAttempts = async () => {
      try {
        setLoading(true);
        const [testRes, attemptsRes] = await Promise.all([
          testApi.getTestById(testId),
          testApi.getTestAttempts(testId),
        ]);
        setTest(testRes.data.test);
        setAttempts(attemptsRes.data.attempts || []);
      } catch (err) {
        dispatch(showToast('error', 'Failed to load test attempts.'));
      } finally {
        setLoading(false);
      }
    };
    fetchAttempts();
  }, [testId, dispatch]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {/* Back button */}
      <Link
        to="/instructor/tests"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Test Management
      </Link>

      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
              Exam Participation & Proctoring Audit
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
              {test?.title || 'Examination Test'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Total candidates logged: {attempts.length} attempts
            </p>
          </div>

          <a
            href={testApi.getExportCsvUrl(testId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Attempts CSV</span>
          </a>
        </div>
      </div>

      {/* Attempts Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {attempts.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon={Users}
              title="No student attempts yet"
              description="Students who take this exam will have their scores and proctoring telemetry recorded here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Candidate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Accuracy</th>
                  <th className="py-3 px-4">Tab Switches</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((att) => {
                  const isSubmitted = att.status === 'submitted';
                  return (
                    <tr key={att._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        <p>{att.userId?.name || 'Candidate'}</p>
                        <p className="text-[11px] font-normal text-slate-400">{att.userId?.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isSubmitted
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                          }`}
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                        {att.score} / {att.maxScore} ({att.percentage}%)
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {att.correctCount} Correct • {att.incorrectCount} Wrong
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            (att.tabSwitches || 0) > 0 ? 'text-amber-600 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {(att.tabSwitches || 0) > 0 && <ShieldAlert className="w-3.5 h-3.5" />}
                          {att.tabSwitches || 0} switch(es)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {att.submittedAt ? new Date(att.submittedAt).toLocaleString() : 'In Progress'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {isSubmitted && (
                          <Link
                            to={`/student/result/${att._id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 transition-colors"
                          >
                            <Eye className="w-3 h-3" />
                            View Result
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestAttemptsPage;
