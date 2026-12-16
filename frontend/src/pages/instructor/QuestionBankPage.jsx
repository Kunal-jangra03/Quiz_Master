import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { questionApi } from '../../api/questionApi';
import { showToast } from '../../features/ui/uiSlice';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import {
  FileQuestion,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  UploadCloud,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';

const QuestionBankPage = () => {
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');

  // Modal State for Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [formTopic, setFormTopic] = useState('');
  const [formDifficulty, setFormDifficulty] = useState('medium');
  const [formType, setFormType] = useState('single');
  const [formText, setFormText] = useState('');
  const [options, setOptions] = useState([
    { id: 'A', text: '' },
    { id: 'B', text: '' },
    { id: 'C', text: '' },
    { id: 'D', text: '' },
  ]);
  const [correctIds, setCorrectIds] = useState(['A']);
  const [explanation, setExplanation] = useState('');
  const [marks, setMarks] = useState(1);

  const dispatch = useDispatch();

  const fetchQuestions = async (page = 1) => {
    try {
      setLoading(true);
      const res = await questionApi.getQuestions({
        page,
        limit: 15,
        search,
        topic: selectedTopic,
        difficulty: selectedDifficulty,
      });
      setQuestions(res.data.questions || []);
      setPagination(res.data.pagination || { page: 1, limit: 15, total: 0, pages: 1 });
      setTopics(res.data.topics || []);
    } catch (err) {
      dispatch(showToast('error', 'Failed to fetch question bank.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions(1);
  }, [selectedTopic, selectedDifficulty]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchQuestions(1);
  };

  const handleOpenCreateModal = () => {
    setEditingQuestion(null);
    setFormTopic('');
    setFormDifficulty('medium');
    setFormType('single');
    setFormText('');
    setOptions([
      { id: 'A', text: '' },
      { id: 'B', text: '' },
      { id: 'C', text: '' },
      { id: 'D', text: '' },
    ]);
    setCorrectIds(['A']);
    setExplanation('');
    setMarks(1);
    setModalOpen(true);
  };

  const handleOpenEditModal = (q) => {
    setEditingQuestion(q);
    setFormTopic(q.topic);
    setFormDifficulty(q.difficulty || 'medium');
    setFormType(q.type || 'single');
    setFormText(q.text);
    setOptions(q.options || []);
    setCorrectIds(q.correctOptionIds || []);
    setExplanation(q.explanation || '');
    setMarks(q.marks || 1);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      await questionApi.deleteQuestion(id);
      dispatch(showToast('success', 'Question deleted successfully.'));
      fetchQuestions(pagination.page);
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Delete failed.'));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formTopic || !formText) return;

    const validOptions = options.filter((o) => o.text.trim() !== '');
    if (validOptions.length < 2) {
      dispatch(showToast('error', 'A question must contain at least 2 valid options.'));
      return;
    }

    if (correctIds.length === 0) {
      dispatch(showToast('error', 'Please select at least one correct option.'));
      return;
    }

    const payload = {
      topic: formTopic.trim(),
      difficulty: formDifficulty,
      type: formType,
      text: formText.trim(),
      options: validOptions,
      correctOptionIds: correctIds,
      explanation: explanation.trim(),
      marks: Number(marks) || 1,
    };

    try {
      setSaving(true);
      if (editingQuestion) {
        await questionApi.updateQuestion(editingQuestion._id, payload);
        dispatch(showToast('success', 'Question updated successfully!'));
      } else {
        await questionApi.createQuestion(payload);
        dispatch(showToast('success', 'Question added to bank!'));
      }
      setModalOpen(false);
      fetchQuestions(pagination.page);
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Error saving question.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleCorrectOption = (optId) => {
    if (formType === 'single') {
      setCorrectIds([optId]);
    } else {
      if (correctIds.includes(optId)) {
        setCorrectIds(correctIds.filter((id) => id !== optId));
      } else {
        setCorrectIds([...correctIds, optId]);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Question Bank</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, filter, and organize assessment questions with automated answer secrecy
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={questionApi.getSampleCsvUrl()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Sample CSV</span>
          </a>
          <Link
            to="/instructor/import"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-colors"
          >
            <UploadCloud className="w-4 h-4 text-indigo-600" />
            <span>Import CSV</span>
          </Link>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            <span>New Question</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions by text or keyword..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Questions Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading question bank...</div>
        ) : questions.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon={FileQuestion}
              title="No questions found"
              description="Create a question manually or import multiple rows using our CSV template."
              actionText="Add Question"
              onAction={handleOpenCreateModal}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Question</th>
                  <th className="py-3 px-4">Topic</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Marks</th>
                  <th className="py-3 px-4">Correct</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {questions.map((q) => (
                  <tr key={q._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-slate-800 max-w-sm truncate">
                      {q.text}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{q.topic}</td>
                    <td className="py-3.5 px-4 capitalize">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          q.difficulty === 'hard'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : q.difficulty === 'medium'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 capitalize">{q.type}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-indigo-600">
                      {q.marks || 1}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-600">
                      {(q.correctOptionIds || []).join(', ')}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEditModal(q)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit question"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(q._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} questions)
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchQuestions(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchQuestions(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Question Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingQuestion ? 'Edit Question' : 'Create New Question'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Topic
              </label>
              <input
                type="text"
                required
                value={formTopic}
                onChange={(e) => setFormTopic(e.target.value)}
                placeholder="e.g. Algorithms"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Difficulty
              </label>
              <select
                value={formDifficulty}
                onChange={(e) => setFormDifficulty(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Question Type
              </label>
              <select
                value={formType}
                onChange={(e) => {
                  setFormType(e.target.value);
                  if (e.target.value === 'single' && correctIds.length > 1) {
                    setCorrectIds([correctIds[0] || 'A']);
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="single">Single Choice (Radio)</option>
                <option value="multiple">Multiple Choice (Checkboxes)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Question Statement
            </label>
            <textarea
              required
              rows={3}
              value={formText}
              onChange={(e) => setFormText(e.target.value)}
              placeholder="Enter the question text..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20 resize-none"
            ></textarea>
          </div>

          {/* Options input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Options & Correct Answer Selection
            </label>
            <p className="text-[11px] text-slate-400">
              Click the option letter to toggle it as the correct answer key.
            </p>
            {options.map((opt, i) => {
              const isCorrect = correctIds.includes(opt.id);
              return (
                <div key={opt.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCorrectOption(opt.id)}
                    className={`w-8 h-8 rounded-lg font-bold text-xs shrink-0 transition-colors ${
                      isCorrect
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                    title="Toggle correct answer"
                  >
                    {opt.id}
                  </button>
                  <input
                    type="text"
                    required={i < 2}
                    value={opt.text}
                    onChange={(e) => {
                      const newOpts = [...options];
                      newOpts[i].text = e.target.value;
                      setOptions(newOpts);
                    }}
                    placeholder={`Option ${opt.id} text...`}
                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Marks Awarded
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Explanation (Revealed after submission)
              </label>
              <input
                type="text"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Reason or working solution..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20"
            >
              {saving ? 'Saving...' : editingQuestion ? 'Update Question' : 'Save Question'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default QuestionBankPage;
