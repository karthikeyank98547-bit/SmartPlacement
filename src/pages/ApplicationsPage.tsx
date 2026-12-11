import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { managementApi } from '../services/api';
import type { AnalyticsFiltersState } from '../types/analytics';

const STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn'];

export const ApplicationsPage: React.FC<{
  filters: AnalyticsFiltersState;
  globalSearch: string;
}> = ({ filters, globalSearch }) => {
  const [items, setItems] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 12, totalCount: 0, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const effectiveSearch = search || globalSearch;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await managementApi.getApplications({
        academicYear: filters.academicYear,
        status: statusFilter,
        search: effectiveSearch,
        page,
        pageSize: 12,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } finally {
      setLoading(false);
    }
  }, [filters.academicYear, statusFilter, effectiveSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (applicationId: number, newStatus: string) => {
    setUpdatingId(applicationId);
    try {
      await managementApi.updateApplicationStatus(applicationId, newStatus);
      await load();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Application Pipeline</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Update candidate stages in real time — transitions automatically issue offers and refresh dashboard analytics
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', ...STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st === 'ALL' ? 'All Stages' : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search student or company..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">CGPA</th>
                <th className="px-4 py-3">Company &amp; Role</th>
                <th className="px-4 py-3 text-right">CTC (LPA)</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Pipeline Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading applications...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                    No applications match the selected filter.
                  </td>
                </tr>
              ) : (
                items.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{app.studentName}</div>
                      <div className="text-xs font-mono text-slate-500">{app.rollNumber}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{app.department}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {Number(app.cgpa).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{app.companyName}</div>
                      <div className="text-xs text-slate-500">{app.jobRole}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-800">
                      {Number(app.salaryLpa).toFixed(1)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {String(app.appliedAt).slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={updatingId === app.id}
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Page {pagination.page} of {pagination.totalPages} · {pagination.totalCount} applications
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="h-8 px-2.5 inline-flex items-center gap-1 border border-slate-200 rounded-md disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 px-2.5 inline-flex items-center gap-1 border border-slate-200 rounded-md disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
