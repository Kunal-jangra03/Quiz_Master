import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { testApi } from '../../api/testApi';
import { questionApi } from '../../api/questionApi';
import { showToast } from '../../features/ui/uiSlice';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Clock,
  Layers,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

const CreateEditTestPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [availableQuestions, setAvailableQuestions] = useState([]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMins, setDurationMins] = useState(30);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0.25);
  const [shuffle, setShuffle] = useState(false);
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');

  // Sections: [{ name: '', questionIds: [] }]
  const [sections, setSections] = useState([
    { name: 'Section 1: General Assessment', questionIds: [] },
  ]);

  // Fetch available questions from question bank
  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const res = await questionApi.getQuestions({ limit: 100 });
        setAvailableQuestions(res.data.questions || []);
      } catch (err) {
        dispatch(showToast('error', 'Failed to load question bank for test building.'));
      }
    };
    fetchQuestions();
  }, [dispatch]);

  // If in edit mode, fetch existing test details
  useEffect(() => {
    if (!isEditMode) return;

    const fetchTest = async () => {
      try {
        setLoading(true);
        const res = await testApi.getTestById(id);
        const t = res.data.test;
        setTitle(t.title);
        setDescription(t.description || '');
        setDurationMins(t.durationMins);
        setMarksPerQuestion(t.marksPerQuestion || 1);
        setNegativeMarks(t.negativeMarks || 0);
        setShuffle(Boolean(t.shuffle));
        if (t.opensAt) setOpensAt(new Date(t.opensAt).toISOString().slice(0, 16));
        if (t.closesAt) setClosesAt(new Date(t.closesAt).toISOString().slice(0, 16));

        if (t.sections?.length > 0) {
          setSections(
            t.sections.map((s) => ({
              name: s.name,
              questionIds: (s.questionIds || []).map((q) => (q._id ? q._id : q)),
            }))
          );
        }
      } catch (err) {
        dispatch(showToast('error', 'Failed to load test for editing.'));
        navigate('/instructor/tests');
      } finally {
        setLoading(false);
      }
    };

    fetchTest();
  }, [id, isEditMode, dispatch, navigate]);

  const handleAddSection = () => {
    setSections([
      ...sections,
      { name: `Section ${sections.length + 1}`, questionIds: [] },
    ]);
  };

  const handleRemoveSection = (idx) => {
    if (sections.length === 1) {
      dispatch(showToast('warning', 'A test must have at least one section.'));
      return;
    }
    setSections(sections.filter((_, i) => i !== idx));
  };

  const handleSectionNameChange = (idx, name) => {
    const updated = [...sections];
    updated[idx].name = name;
    setSections(updated);
  };

  const handleToggleQuestionInSection = (sectionIdx, qId) => {
    const updated = [...sections];
    const qIds = updated[sectionIdx].questionIds;

    if (qIds.includes(qId)) {
      updated[sectionIdx].questionIds = qIds.filter((id) => id !== qId);
    } else {
      updated[sectionIdx].questionIds = [...qIds, qId];
    }
    setSections(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      dispatch(showToast('error', 'Test title is required.'));
      return;
    }

    const totalAssignedQuestions = sections.reduce(
      (sum, s) => sum + s.questionIds.length,
      0
    );

    if (totalAssignedQuestions === 0) {
      dispatch(showToast('error', 'Please assign at least one question to your test sections.'));
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      durationMins: Number(durationMins),
      marksPerQuestion: Number(marksPerQuestion),
      negativeMarks: Number(negativeMarks),
      shuffle,
      opensAt: opensAt ? new Date(opensAt).toISOString() : null,
      closesAt: closesAt ? new Date(closesAt).toISOString() : null,
      sections,
    };

    try {
      setSaving(true);
      if (isEditMode) {
        await testApi.updateTest(id, payload);
        dispatch(showToast('success', 'Test updated successfully!'));
      } else {
        await testApi.createTest(payload);
        dispatch(showToast('success', 'Test created successfully as draft!'));
      }
      navigate('/instructor/tests');
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Error saving test.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Back button */}
      <Link
        to="/instructor/tests"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Test Management
      </Link>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {isEditMode ? 'Edit Examination' : 'Author New Examination'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure timing, sections, availability deadlines, and grading formulas
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2 shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : isEditMode ? 'Update Test' : 'Create Test'}</span>
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Test Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full-Stack Engineering Mock Exam"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Description / Examination Scope
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the coverage, target syllabus, or guidelines..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none"
              ></textarea>
            </div>

            {/* Test Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="360"
                  required
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Marks per Question
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  required
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Negative Mark Penalty
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  required
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>

            {/* Availability Window */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Opens At (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={opensAt}
                  onChange={(e) => setOpensAt(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Closes At (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={closesAt}
                  onChange={(e) => setClosesAt(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sections & Question Assignment */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Test Sections & Question Bank Mapping</h2>
              <p className="text-xs text-slate-500">
                Organize questions into distinct sections for candidates
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSection}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>Add Section</span>
            </button>
          </div>

          <div className="space-y-6">
            {sections.map((section, sIdx) => (
              <div
                key={sIdx}
                className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    required
                    value={section.name}
                    onChange={(e) => handleSectionNameChange(sIdx, e.target.value)}
                    placeholder="Section Name (e.g. Core Algorithms)"
                    className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-indigo-600 px-2.5 py-1 bg-indigo-50 rounded-lg">
                      {section.questionIds.length} Questions Selected
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(sIdx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Available questions picker for this section */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 max-h-56 overflow-y-auto space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Select Questions from Question Bank:
                  </p>
                  {availableQuestions.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No questions available in question bank.{' '}
                      <Link to="/instructor/questions" className="text-indigo-600 underline">
                        Add questions first
                      </Link>
                      .
                    </p>
                  ) : (
                    availableQuestions.map((q) => {
                      const isChecked = section.questionIds.includes(q._id);
                      return (
                        <label
                          key={q._id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer select-none transition-colors ${
                            isChecked
                              ? 'bg-indigo-50/70 border-indigo-300 text-indigo-950 font-medium'
                              : 'hover:bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleQuestionInSection(sIdx, q._id)}
                            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <div className="flex-1 overflow-hidden">
                            <span className="font-bold text-indigo-700 mr-2">[{q.topic}]</span>
                            <span className="truncate block">{q.text}</span>
                          </div>
                          <span className="shrink-0 text-slate-400 font-mono text-[10px]">
                            {q.marks || 1} M
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to="/instructor/tests"
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20"
          >
            {saving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Examination'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateEditTestPage;
