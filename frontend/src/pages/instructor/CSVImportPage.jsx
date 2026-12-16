import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { questionApi } from '../../api/questionApi';
import { showToast } from '../../features/ui/uiSlice';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileText,
} from 'lucide-react';

const CSVImportPage = () => {
  const [file, setFile] = useState(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [errors, setErrors] = useState([]);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        dispatch(showToast('error', 'Only .csv files are supported.'));
        return;
      }
      setFile(selectedFile);
      setValidationResult(null);
      setErrors([]);
    }
  };

  const handleValidateAndPreview = async () => {
    if (!file) return;

    try {
      setValidating(true);
      setErrors([]);
      const formData = new FormData();
      formData.append('file', file);

      const res = await questionApi.importQuestions(formData, true);
      setValidationResult(res.data);
      dispatch(showToast('success', res.data.message));
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || []);
        dispatch(showToast('error', err.response.data.message));
      } else {
        dispatch(showToast('error', err.response?.data?.message || 'Validation failed.'));
      }
    } finally {
      setValidating(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!file) return;

    try {
      setImporting(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await questionApi.importQuestions(formData, false);
      dispatch(showToast('success', res.data.message));
      navigate('/instructor/questions');
    } catch (err) {
      dispatch(showToast('error', err.response?.data?.message || 'Import execution failed.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Back button */}
      <Link
        to="/instructor/questions"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Question Bank
      </Link>

      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Bulk CSV Question Importer
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Import hundreds of questions at once with automated row validation and previewing
            </p>
          </div>

          <a
            href={questionApi.getSampleCsvUrl()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download Sample CSV Template</span>
          </a>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center space-y-4 hover:border-indigo-400 transition-colors bg-slate-50/50">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <UploadCloud className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              {file ? file.name : 'Choose a CSV file or drag & drop'}
            </p>
            <p className="text-xs text-slate-400">
              Required headers: topic, difficulty, type, text, optionA, optionB, correctOptionIds, marks
            </p>
          </div>

          <label className="inline-block">
            <span className="px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold shadow-sm hover:bg-slate-50 cursor-pointer transition-colors">
              Browse CSV File
            </span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {file && !validationResult && errors.length === 0 && (
          <div className="flex justify-end">
            <button
              onClick={handleValidateAndPreview}
              disabled={validating}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
            >
              {validating ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Validate CSV & Preview</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}

        {/* Validation Errors Table */}
        {errors.length > 0 && (
          <div className="space-y-3 p-5 rounded-2xl bg-rose-50 border border-rose-200">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>Row-Level Validation Errors Detected ({errors.length} Rows)</span>
            </div>
            <p className="text-xs text-rose-700">
              No questions were imported. Please fix the following row errors in your CSV and re-upload.
            </p>

            <div className="overflow-x-auto max-h-60 mt-2">
              <table className="w-full text-left text-xs bg-white rounded-xl border border-rose-200">
                <thead className="bg-rose-100 text-rose-900 font-semibold border-b border-rose-200">
                  <tr>
                    <th className="py-2.5 px-3">Row #</th>
                    <th className="py-2.5 px-3">Question Text Snippet</th>
                    <th className="py-2.5 px-3">Validation Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100">
                  {errors.map((err, i) => (
                    <tr key={i} className="hover:bg-rose-50/50">
                      <td className="py-2 px-3 font-mono font-bold text-rose-800">Row {err.row}</td>
                      <td className="py-2 px-3 text-slate-700 max-w-xs truncate">{err.question}</td>
                      <td className="py-2 px-3 text-rose-600 font-medium">
                        {(err.reasons || []).join(' • ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Successful Validation Preview */}
        {validationResult && (
          <div className="space-y-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Validation Passed! Ready to import {validationResult.totalCount} questions.</span>
              </div>

              <button
                onClick={handleExecuteImport}
                disabled={importing}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2"
              >
                {importing ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Confirm & Bulk Import</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Preview of first questions */}
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-emerald-800">Sample Row Preview:</p>
              <div className="space-y-2">
                {(validationResult.previewQuestions || []).map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-xl border border-emerald-100 text-xs text-slate-700 flex items-start justify-between gap-4"
                  >
                    <div>
                      <span className="font-bold text-indigo-600 mr-2">[{q.topic}]</span>
                      <span>{q.text}</span>
                    </div>
                    <span className="shrink-0 font-bold text-emerald-700">
                      Ans: {q.correctOptionIds.join(', ')} ({q.marks} Mark)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CSVImportPage;
