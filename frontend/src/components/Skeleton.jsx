import React from 'react';

export const CardSkeleton = () => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm animate-pulse space-y-4">
    <div className="flex justify-between items-start">
      <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-lg w-3/4"></div>
      <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-16"></div>
    </div>
    <div className="space-y-2">
      <div className="h-4 bg-slate-100 dark:bg-slate-800/60 rounded w-full"></div>
      <div className="h-4 bg-slate-100 dark:bg-slate-800/60 rounded w-5/6"></div>
    </div>
    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-24"></div>
      <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded-xl w-28"></div>
    </div>
  </div>
);

export const TableRowSkeleton = ({ columns = 5 }) => (
  <tr className="animate-pulse border-b border-slate-100 dark:border-slate-800">
    {Array.from({ length: columns }).map((_, i) => (
      <td key={i} className="py-4 px-4">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4/5"></div>
      </td>
    ))}
  </tr>
);

export const StatsCardSkeleton = () => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm animate-pulse flex items-center gap-4">
    <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
    <div className="space-y-2 flex-1">
      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
      <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
    </div>
  </div>
);
