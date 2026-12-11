import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { analyticsApi } from '../services/api';
import type { AnalyticsFiltersState, DepartmentPlacementItem, OverviewResponse } from '../types/analytics';

export const ReportsPage: React.FC<{ filters: AnalyticsFiltersState }> = ({ filters }) => {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [departments, setDepartments] = useState<DepartmentPlacementItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([analyticsApi.getOverview(filters), analyticsApi.getDepartmentWise(filters)])
      .then(([ov, dept]) => {
        setOverview(ov);
        setDepartments(dept);
      })
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Placement Reports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Audited SQL summaries and downloadable CSV exports for academic accreditation
          </p>
        </div>
        <button
          type="button"
          onClick={() => analyticsApi.downloadCsvReport(filters)}
          className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export Full CSV Report</span>
        </button>
      </div>

      {loading || !overview ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          Generating SQL placement audit...
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Cohort Summary ({filters.academicYear === 'ALL' ? 'All Academic Cycles' : filters.academicYear})
              </h2>
              <p className="text-xs text-slate-500">
                Unique placed students: {overview.selectedCandidates.uniqueCount} · Total offers issued: {overview.selectedCandidates.totalOffers} · Placement rate: {overview.placementPercentage.percentage}% ({overview.placementPercentage.denominatorLabel})
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Total Students</th>
                  <th className="px-4 py-3 text-right">Eligible Students</th>
                  <th className="px-4 py-3 text-right">Unique Placed</th>
                  <th className="px-4 py-3 text-right">Placement % (Eligible)</th>
                  <th className="px-4 py-3 text-right">Placement % (Cohort)</th>
                  <th className="px-4 py-3 text-right">Avg CGPA</th>
                  <th className="px-4 py-3 text-right">Avg Salary (LPA)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {departments.map((d) => (
                  <tr key={d.department} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{d.department}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{d.totalStudents}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{d.eligibleStudents}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      {d.placedStudents}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-blue-700">
                      {d.placementPercentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {d.cohortPlacementPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {d.avgCgpa.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                      {d.avgSalaryLpa.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
