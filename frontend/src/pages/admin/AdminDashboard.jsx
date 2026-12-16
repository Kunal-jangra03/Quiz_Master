import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { adminApi } from '../../api/adminApi';
import { showToast } from '../../features/ui/uiSlice';
import { StatsCardSkeleton } from '../../components/Skeleton';
import {
  Users,
  Shield,
  Layers,
  FileQuestion,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  BarChart2,
} from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await adminApi.getAdminStats();
        setStats(res.data.stats);
      } catch (err) {
        dispatch(showToast('error', 'Failed to load administrator statistics.'));
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [dispatch]);

  const roleCounts = { student: 0, instructor: 0, admin: 0 };
  (stats?.roleBreakdown || []).forEach((r) => {
    roleCounts[r._id] = r.count;
  });

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-100">
            System Administration
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Platform Master Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            System-wide telemetry, user authorization controls, and exam engine health
          </p>
        </div>

        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] w-fit"
        >
          <Users className="w-4 h-4" />
          <span>Manage User Accounts</span>
        </Link>
      </div>

      {/* KPI Stats */}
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
              <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Users</p>
                <p className="text-2xl font-bold text-slate-900">{stats?.totalUsers || 0}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Mock Tests</p>
                <p className="text-2xl font-bold text-slate-900">{stats?.totalTests || 0}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileQuestion className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Question Bank</p>
                <p className="text-2xl font-bold text-slate-900">{stats?.totalQuestions || 0}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Attempts</p>
                <p className="text-2xl font-bold text-slate-900">{stats?.totalAttempts || 0}</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Role Breakdown Cards */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">User Role Distribution</h2>
          <p className="text-xs text-slate-500">Active role privileges across platform accounts</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Candidates / Students</span>
            <p className="text-3xl font-extrabold text-indigo-950">{roleCounts.student || 0}</p>
            <p className="text-[11px] text-indigo-800">Authorized to take published tests and view scorecards</p>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-100 space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Instructors / Authors</span>
            <p className="text-3xl font-extrabold text-amber-950">{roleCounts.instructor || 0}</p>
            <p className="text-[11px] text-amber-800">Authorized to manage questions, author tests, and view audits</p>
          </div>

          <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-100 space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">Platform Administrators</span>
            <p className="text-3xl font-extrabold text-purple-950">{roleCounts.admin || 0}</p>
            <p className="text-[11px] text-purple-800">Full system oversight and role authorization rights</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <span>View Full User Directory & Permissions</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
