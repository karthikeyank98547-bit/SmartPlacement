import React from 'react';
import { Clock } from 'lucide-react';
import type { RecentActivityItem } from '../types/analytics';

interface RecentActivityListProps {
  items: RecentActivityItem[];
  loading: boolean;
}

const STATUS_TEXT_COLOR: Record<string, string> = {
  Selected: 'text-emerald-700',
  Shortlisted: 'text-violet-700',
  Interview: 'text-amber-700',
  Applied: 'text-blue-700',
  Rejected: 'text-red-700',
  Withdrawn: 'text-slate-500',
};

export const RecentActivityList: React.FC<RecentActivityListProps> = ({ items, loading }) => {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Recent Placement Activity
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Latest status transitions and offer issuances
          </p>
        </div>
        <Clock className="w-4 h-4 text-slate-400" />
      </div>

      <div className="divide-y divide-slate-100 flex-1 overflow-y-auto max-h-[440px]">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="px-5 py-3.5 animate-pulse space-y-2">
              <div className="h-3.5 w-40 bg-slate-200 rounded" />
              <div className="h-3 w-56 bg-slate-100 rounded" />
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No placement activity found for the selected criteria.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="px-5 py-3.5 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-900 truncate">
                  {item.studentName}
                </span>
                <span className={`text-xs font-semibold shrink-0 ${STATUS_TEXT_COLOR[item.status] || 'text-slate-600'}`}>
                  {item.status}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500 flex items-center justify-between gap-2">
                <span className="truncate">
                  {item.companyName} · {item.jobRole} · {item.department}
                </span>
                <span className="font-mono tabular-nums text-slate-700 shrink-0">
                  {item.salaryLpa} LPA
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
