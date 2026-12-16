import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Clock,
  ShieldCheck,
  BarChart3,
  FileText,
  UploadCloud,
  CheckCircle,
  GraduationCap,
  ArrowRight,
  Sparkles,
  Users,
} from 'lucide-react';

const LandingPage = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'instructor') return '/instructor';
    return '/student';
  };

  return (
    <div className="space-y-20 pb-20 transition-colors duration-200">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.100),white)] dark:bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.950),theme(colors.slate.950))] opacity-70 transition-colors duration-200" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Generation Online Examination Engine</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight max-w-4xl mx-auto leading-[1.15]">
            Master Mock Exams with{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500 dark:from-indigo-400 dark:to-blue-400">
              Authoritative Precision
            </span>{' '}
            & Live Analytics
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            A production-ready assessment cloud equipped with server-synchronized timers, cheat-resistant tab monitoring, instant topic mastery analytics, and verifiable PDF scorecards.
          </p>

          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            {isAuthenticated ? (
              <Link
                to={getDashboardPath()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
              >
                Go to Your Dashboard
                <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
                >
                  Start Practicing Free
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold border border-slate-200 dark:border-slate-800 shadow-sm transition-all"
                >
                  Candidate Sign In
                </Link>
              </>
            )}
          </div>

          {/* Quick Demo Credentials Banner */}
          <div className="max-w-3xl mx-auto mt-10 p-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-indigo-100 dark:border-indigo-900/40 shadow-sm backdrop-blur-sm text-left transition-colors duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Pre-Configured Demo Credentials (Instant Access)
              </span>
              <Link to="/login" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                Click to Auto-fill in Login →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-700">
                <p className="font-bold text-slate-800 dark:text-slate-100">Student Account</p>
                <p className="text-slate-500 dark:text-slate-400 font-mono mt-0.5">student@quizplatform.com</p>
                <p className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">Pass: Student@12345</p>
              </div>
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-100 dark:border-amber-900/40">
                <p className="font-bold text-amber-900 dark:text-amber-200">Instructor Account</p>
                <p className="text-amber-800 dark:text-amber-300 font-mono mt-0.5">instructor@quizplatform.com</p>
                <p className="text-amber-600 dark:text-amber-400 font-mono text-[11px]">Pass: Instructor@12345</p>
              </div>
              <div className="p-3 bg-purple-50/60 dark:bg-purple-950/40 rounded-xl border border-purple-100 dark:border-purple-900/40">
                <p className="font-bold text-purple-900 dark:text-purple-200">Admin Account</p>
                <p className="text-purple-800 dark:text-purple-300 font-mono mt-0.5">admin@quizplatform.com</p>
                <p className="text-purple-600 dark:text-purple-400 font-mono text-[11px]">Pass: Admin@12345</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Feature Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <h2 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
            Architecture & Engineering
          </h2>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Designed for Reliability, Security & Fairness
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unlike basic client-side quiz widgets, QuizMaster implements enterprise examination protocols.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Server-Authoritative Clock</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Timers are measured directly against UTC timestamps stored in the database. Changing device time or pausing the browser cannot cheat the countdown.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Anti-Leak Answer Secrecy</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Answer keys are strictly removed on the backend before questions reach the candidate. Grading is executed entirely server-side with negative marking.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Real-Time Topic Analytics</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Interactive radar and accuracy charts break down strengths across every subject topic, calculating rank and percentile among peers.
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Cryptographic PDF Scorecards</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Generate officially formatted PDF result scorecards with student marks, percentile rank, integrity logs, and topic mastery summaries.
            </p>
          </div>

          {/* Card 5 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Bulk CSV Question Importer</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Instructors can upload hundreds of questions simultaneously with row-level validation errors, downloadable templates, and import previews.
            </p>
          </div>

          {/* Card 6 */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Three-Tier Role Management</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Distinct dashboards for Students, Instructors, and Administrators with granular resource ownership and isolated permissions.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Box */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-tr from-slate-900 to-indigo-950 dark:from-slate-950 dark:to-indigo-950 rounded-3xl p-10 sm:p-16 text-center text-white space-y-6 shadow-xl relative overflow-hidden border border-slate-800">
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Ready to Experience High-Performance Assessments?
            </h2>
            <p className="text-slate-300 text-base leading-relaxed">
              Log in with our one-click demo credentials or register a candidate account to take the full 20-question Software Engineering mock test right now.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-indigo-500 hover:bg-indigo-600 font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:scale-105"
            >
              Sign In to Demo
            </Link>
            <Link
              to="/about"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-semibold border border-slate-700 transition-all"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
