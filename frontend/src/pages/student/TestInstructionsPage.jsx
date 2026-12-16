import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { testApi } from '../../api/testApi';
import { attemptApi } from '../../api/attemptApi';
import { showToast } from '../../features/ui/uiSlice';
import Modal from '../../components/Modal';
import {
  Clock,
  AlertTriangle,
  Layers,
  Award,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Calendar,
} from 'lucide-react';

const TestInstructionsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  useEffect(() => {
    const fetchTestDetails = async () => {
      try {
        setLoading(true);
        const res = await testApi.getTestById(id);
        const testData = res.data.test;
        const userAttempt = res.data.userAttempt;

        if (userAttempt) {
          if (userAttempt.status === 'submitted') {
            dispatch(showToast('info', 'You have already submitted this test. Viewing result.'));
            navigate(`/student/result/${userAttempt._id}`, { replace: true });
            return;
          } else if (userAttempt.status === 'in_progress') {
            // Already started - can directly go to taking page
            dispatch(showToast('info', 'Resuming active attempt in progress.'));
            navigate(`/student/test/${id}/take`, { replace: true });
            return;
          }
        }

        setTest(testData);
      } catch (err) {
        dispatch(showToast('error', err.response?.data?.message || 'Failed to load test details.'));
        navigate('/student');
      } finally {
        setLoading(false);
      }
    };

    fetchTestDetails();
  }, [id, dispatch, navigate]);

  const handleStartTest = async () => {
    try {
      setStarting(true);
      const res = await attemptApi.startTest(id);
      dispatch(showToast('success', 'Test initiated! Live server timer started.'));
      navigate(`/student/test/${id}/take`);
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Could not start test.'));
      setConfirmModalOpen(false);
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!test) return null;

  const totalQuestions = (test.sections || []).reduce(
    (acc, sec) => acc + (sec.questionIds ? sec.questionIds.length : 0),
    0
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      {/* Back button */}
      <Link
        to="/student"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
              Examination Instructions
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {test.title}
            </h1>
          </div>
          <button
            onClick={() => setConfirmModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] shrink-0"
          >
            Start Test Now
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
          {test.description || 'This mock examination evaluates core software engineering competencies and analytical aptitude under timed conditions.'}
        </p>

        {/* Test Parameters Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-xs text-slate-400 block font-medium">Duration</span>
            <span className="text-base font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
              <Clock className="w-4 h-4 text-indigo-500" />
              {test.durationMins} Minutes
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-xs text-slate-400 block font-medium">Total Questions</span>
            <span className="text-base font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
              <Layers className="w-4 h-4 text-blue-500" />
              {totalQuestions} Questions
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-xs text-slate-400 block font-medium">Test Sections</span>
            <span className="text-base font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
              <Award className="w-4 h-4 text-emerald-500" />
              {test.sections?.length || 1} Sections
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <span className="text-xs text-slate-400 block font-medium">Negative Marking</span>
            <span className="text-base font-bold text-rose-600 flex items-center gap-1.5 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              -{test.negativeMarks || 0} Per Wrong
            </span>
          </div>
        </div>
      </div>

      {/* Sections Breakdown */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Sections Included</h2>
        <div className="space-y-3">
          {(test.sections || []).map((sec, idx) => (
            <div
              key={sec._id || idx}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
            >
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  Section {idx + 1}
                </span>
                <p className="text-sm font-semibold text-slate-900">{sec.name}</p>
              </div>
              <span className="px-3 py-1 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
                {sec.questionIds?.length || 0} Questions
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Rules and Anti-Cheat Guidelines */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-indigo-600" />
          Examination Guidelines & Technical Rules
        </h2>

        <div className="space-y-3.5 text-sm text-slate-600">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              <strong>Server-Synchronized Timer:</strong> The countdown timer runs on UTC server timestamps. Pausing, altering device time, or closing the tab does not stop the exam clock.
            </p>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              <strong>Autosave:</strong> All answered options are automatically synced to the server every 30 seconds and when navigating questions. If your connection drops, refreshing restores saved answers.
            </p>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              <strong>Integrity Telemetry:</strong> Switching tabs or minimizing the browser triggers an integrity log recorded on your official attempt history.
            </p>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              <strong>Single Attempt Policy:</strong> Each candidate may only submit one attempt for this examination. Scores, percentiles, and answer review explanations will be generated immediately upon submission.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            onClick={() => setConfirmModalOpen(true)}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
          >
            I Understand, Start Test
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Confirm Test Launch"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            You are about to start <strong>{test.title}</strong>. Your {test.durationMins}-minute timer will begin immediately on the server.
          </p>

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Do not switch tabs during testing
            </p>
            <p>Tab switches and backgrounding are logged to the exam proctoring audit log.</p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setConfirmModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleStartTest}
              disabled={starting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
            >
              {starting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Begin Exam</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TestInstructionsPage;
