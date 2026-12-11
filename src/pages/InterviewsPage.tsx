import React, { useCallback, useEffect, useState } from 'react';
import { managementApi } from '../services/api';
import type { AnalyticsFiltersState } from '../types/analytics';

export const InterviewsPage: React.FC<{ filters: AnalyticsFiltersState }> = ({ filters }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await managementApi.getInterviews({ academicYear: filters.academicYear });
      setRows(data);
    } finally {
      setLoading(false);
    }
  }, [filters.academicYear]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEvaluate = async (
    row: any,
    resultStatus: 'PENDING' | 'PASSED' | 'FAILED' | 'NO_SHOW'
  ) => {
    const key = `${row.applicationId}-${row.roundId}`;
    setSavingKey(key);
    try {
      await managementApi.evaluateInterview({
        applicationId: row.applicationId,
        roundId: row.roundId,
        resultStatus,
        score: resultStatus === 'PASSED' ? 88 : resultStatus === 'FAILED' ? 52 : null,
        notes: `Evaluated via Interview Management console (${resultStatus})`,
      });
      await load();
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Interview Management</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Evaluate candidate interview rounds — final round passes automatically issue offers and update placement metrics
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Company &amp; Role</th>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3">Round Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading interview schedule...
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const key = `${r.applicationId}-${r.roundId}`;
                  return (
                    <tr key={key} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{r.studentName}</div>
                        <div className="text-xs text-slate-500">
                          {r.rollNumber} · {r.department}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{r.companyName}</div>
                        <div className="text-xs text-slate-500">{r.jobRole}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-slate-800">
                          Round {r.roundNumber}: {r.roundName}
                        </div>
                        <div className="text-slate-400">{r.roundType}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {String(r.scheduledAt).slice(0, 16)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                        {r.score !== null && r.score !== undefined ? `${r.score}/100` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={savingKey === key}
                          value={r.resultStatus}
                          onChange={(e) => handleEvaluate(r, e.target.value as any)}
                          className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="PASSED">PASSED</option>
                          <option value="FAILED">FAILED</option>
                          <option value="NO_SHOW">NO_SHOW</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
