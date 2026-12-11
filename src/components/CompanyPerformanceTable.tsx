import React from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { CompanyPerformanceItem } from '../types/analytics';

interface CompanyPerformanceTableProps {
  items: CompanyPerformanceItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSort: (column: string) => void;
  onPageChange: (page: number) => void;
  loading: boolean;
}

export const CompanyPerformanceTable: React.FC<CompanyPerformanceTableProps> = ({
  items,
  pagination,
  search,
  onSearchChange,
  sortBy,
  onSort,
  onPageChange,
  loading,
}) => {
  const columns = [
    { key: 'companyName', label: 'Company', align: 'left' },
    { key: 'totalApplications', label: 'Applications', align: 'right' },
    { key: 'shortlisted', label: 'Shortlisted', align: 'right' },
    { key: 'selected', label: 'Selected', align: 'right' },
    { key: 'selectionPercentage', label: 'Selection %', align: 'right' },
    { key: 'avgPackageLpa', label: 'Avg Package', align: 'right' },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Company Recruitment Performance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            SQL-aggregated conversion funnel and compensation metrics per recruiting partner
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter companies or roles..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className={`inline-flex items-center gap-1 hover:text-slate-900 ${
                      sortBy === col.key ? 'text-blue-700' : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td colSpan={6} className="px-4 py-3.5">
                    <div className="h-4 bg-slate-100 rounded w-full" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                  No recruiting companies match the current filters.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.companyId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{row.companyName}</div>
                    <div className="text-xs text-slate-500">
                      {row.industry} · {row.jobRoles}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {row.totalApplications}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-violet-700 font-medium">
                    {row.shortlistedCandidates}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.selectedCandidates}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${Math.min(100, row.selectionPercentage)}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-medium text-slate-800">
                        {row.selectionPercentage.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {row.avgPackageLpa.toFixed(1)} LPA
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">
          Showing page {pagination.page} of {pagination.totalPages} · {pagination.totalCount} companies
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
