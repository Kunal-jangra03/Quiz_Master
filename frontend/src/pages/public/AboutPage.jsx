import React from 'react';
import { ShieldCheck, Clock, Server, CheckCircle2, Lock, Cpu } from 'lucide-react';

const AboutPage = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16 transition-colors duration-200">
      {/* Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          About QuizMaster Architecture & Security
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          QuizMaster was engineered specifically to solve the vulnerability, timer manipulation, and grading fraud common in basic client-side examination software.
        </p>
      </div>

      {/* Deep Dive Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Why Server-Authoritative Timers Matter</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Many web test engines trust <code>setInterval</code> or local device clocks. If a user tampers with their system clock, their browser countdown resets. In QuizMaster, the server locks <code>startedAt</code> and <code>endsAt</code> in UTC upon test launch. Even if the user alters device time, suspends the tab, or inspects localStorage, the backend strictly rejects answers after <code>endsAt</code>.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Zero-Leak Answer Key Secrecy</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            In many online tests, inspect element reveals the JSON response containing <code>correctAnswer: "A"</code>. In QuizMaster, our Mongoose serialization pipelines strip all <code>correctOptionIds</code> and explanations before payload dispatch. No DevTools inspection or network proxy can reveal answer keys during the live exam.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Server className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Automatic Persistence & Autosave</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Answers are automatically synced to the server every 30 seconds and upon question navigation. If the student experiences unexpected power loss or browser crashes, reopening the test immediately restores previous selections with the accurate remaining server time.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Cpu className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Anti-Cheat Tab Integrity Telemetry</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            QuizMaster monitors HTML5 <code>visibilitychange</code> and window blur events. When a candidate leaves the test tab, an integrity warning is triggered and an event is logged in the attempt document for instructor audit and verification.
          </p>
        </div>
      </div>

      {/* Tech Specifications */}
      <div className="bg-slate-900 dark:bg-slate-900/90 rounded-3xl p-8 sm:p-10 text-white space-y-6 border border-slate-800">
        <h3 className="text-xl font-bold text-indigo-400">Technology Specification Stack</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Frontend</p>
            <p className="text-white font-bold text-sm mt-1">React 18 + Vite</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Styling</p>
            <p className="text-white font-bold text-sm mt-1">Tailwind CSS</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">State Engine</p>
            <p className="text-white font-bold text-sm mt-1">Redux Toolkit</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Backend API</p>
            <p className="text-white font-bold text-sm mt-1">Node.js + Express</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Database</p>
            <p className="text-white font-bold text-sm mt-1">MongoDB Atlas</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Security</p>
            <p className="text-white font-bold text-sm mt-1">Helmet & Rate-Limit</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Reports</p>
            <p className="text-white font-bold text-sm mt-1">PDFKit Stream</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
            <p className="text-slate-400">Data Import</p>
            <p className="text-white font-bold text-sm mt-1">csv-parse + Multer</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
