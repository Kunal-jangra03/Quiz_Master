import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  LayoutDashboard,
  BookOpen,
  FileQuestion,
  UploadCloud,
  Users,
  Settings,
  Award,
  Layers,
  BarChart3,
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useSelector((state) => state.auth);

  const getLinks = () => {
    if (user?.role === 'student') {
      return [
        { to: '/student', label: 'My Dashboard', icon: LayoutDashboard },
        { to: '/student/profile', label: 'Account Profile', icon: Settings },
      ];
    }

    if (user?.role === 'instructor') {
      return [
        { to: '/instructor', label: 'Overview', icon: LayoutDashboard },
        { to: '/instructor/tests', label: 'Manage Tests', icon: Layers },
        { to: '/instructor/questions', label: 'Question Bank', icon: FileQuestion },
        { to: '/instructor/import', label: 'CSV Bulk Import', icon: UploadCloud },
      ];
    }

    if (user?.role === 'admin') {
      return [
        { to: '/admin', label: 'Platform Stats', icon: BarChart3 },
        { to: '/admin/users', label: 'Manage Users', icon: Users },
      ];
    }

    return [];
  };

  const links = getLinks();

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between hidden md:flex shrink-0 transition-colors duration-200">
      <div className="space-y-6">
        {/* User Pill */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {user?.name}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
              {user?.role} Portal
            </p>
          </div>
        </div>

        {/* Links Navigation */}
        <nav className="space-y-1.5">
          <p className="px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
            Navigation Menu
          </p>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/student' || link.to === '/instructor' || link.to === '/admin'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer Info Box */}
      <div className="p-4 bg-gradient-to-br from-indigo-50/70 to-blue-50/70 dark:from-indigo-950/40 dark:to-blue-950/40 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/40">
        <div className="flex items-center gap-2 mb-1 text-indigo-700 dark:text-indigo-400">
          <Award className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wider">QuizMaster Pro</span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
          Server-authoritative timer & cryptographic timestamp grading active.
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
