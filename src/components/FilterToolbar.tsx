import React from 'react';
import { Download, FileText, RefreshCw, RotateCcw } from 'lucide-react';
import type { AnalyticsFiltersState, FilterOptionsResponse } from '../types/analytics';

interface FilterToolbarProps {
  filters: AnalyticsFiltersState;
  options: FilterOptionsResponse | null;
  onChange: (patch: Partial<AnalyticsFiltersState>) => void;
  onReset: () => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  onDownloadReport: () => void;
  refreshing: boolean;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filters,
  options,
  onChange,
  onReset,
  onRefresh,
  onExportCsv,
  onDownloadReport,
  refreshing,
}) => {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">Placement % Denominator:</span>
          <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onChange({ denominator: 'eligible' })}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filters.denominator === 'eligible'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Eligible Students
            </button>
            <button
              type="button"
              onClick={() => onChange({ denominator: 'graduating' })}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filters.denominator === 'graduating'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Graduating Cohort
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Analytics</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onDownloadReport}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {/* 7-Filter Dynamic Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Academic Year</label>
          <select
            value={filters.academicYear}
            onChange={(e) => onChange({ academicYear: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 tabular-nums"
          >
            <option value="ALL">All Academic Years</option>
            {(options?.academicYears || ['2026-27', '2025-26']).map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Graduation Year</label>
          <select
            value={filters.graduationYear}
            onChange={(e) => onChange({ graduationYear: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 tabular-nums"
          >
            <option value="ALL">All Batches</option>
            {(options?.graduationYears || [2027, 2026]).map((yr) => (
              <option key={yr} value={String(yr)}>
                Class of {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Department</label>
          <select
            value={filters.department}
            onChange={(e) => onChange({ department: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">All Departments</option>
            {(options?.departments || ['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil']).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Company</label>
          <select
            value={filters.companyId}
            onChange={(e) => onChange({ companyId: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">All Companies</option>
            {(options?.companies || []).map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Job Role</label>
          <select
            value={filters.jobRole}
            onChange={(e) => onChange({ jobRole: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">All Roles</option>
            {(options?.jobRoles || []).map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Application Status</label>
          <select
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value })}
            className="w-full h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">All Statuses</option>
            {(options?.statuses || ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn']).map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => onChange({ startDate: e.target.value })}
              className="w-full h-9 px-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => onChange({ endDate: e.target.value })}
              className="w-full h-9 px-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 tabular-nums"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
