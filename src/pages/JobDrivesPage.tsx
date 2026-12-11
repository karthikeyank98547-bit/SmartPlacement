import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Plus, X } from 'lucide-react';
import { managementApi } from '../services/api';
import type { AnalyticsFiltersState } from '../types/analytics';

export const JobDrivesPage: React.FC<{ filters: AnalyticsFiltersState }> = ({ filters }) => {
  const [drives, setDrives] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    companyId: 1,
    jobRole: 'Software Engineer',
    academicYear: '2026-27',
    graduationYear: 2027,
    minCgpa: 7.0,
    maxBacklogs: 0,
    eligibleDepartments: 'CSE,AI & DS,ECE',
    salaryLpa: 18.0,
    driveDate: '2026-12-18',
    openPositions: 8,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dr, comp] = await Promise.all([
        managementApi.getDrives({ academicYear: filters.academicYear }),
        managementApi.getCompanies(),
      ]);
      setDrives(dr);
      setCompanies(comp);
      if (comp.length > 0 && !form.companyId) {
        setForm((prev) => ({ ...prev, companyId: comp[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [filters.academicYear]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await managementApi.createDrive(form);
    setModalOpen(false);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Campus Job Drives</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Active and completed recruitment drives with dynamic SQL eligibility criteria
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Job Drive</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Company &amp; Role</th>
                <th className="px-4 py-3">Eligible Depts</th>
                <th className="px-4 py-3 text-right">Min CGPA</th>
                <th className="px-4 py-3 text-right">Max Backlogs</th>
                <th className="px-4 py-3 text-right">CTC (LPA)</th>
                <th className="px-4 py-3 text-right">Applicants</th>
                <th className="px-4 py-3 text-right">Selected</th>
                <th className="px-4 py-3">Drive Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading job drives...
                  </td>
                </tr>
              ) : (
                drives.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-medium text-slate-900">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{d.companyName}</span>
                      </div>
                      <div className="text-xs text-slate-500 pl-5">{d.jobRole}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{d.eligibleDepartments}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                      {Number(d.minCgpa).toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {d.maxBacklogs}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-blue-700">
                      {Number(d.salaryLpa).toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {d.applicantsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {d.selectedCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {d.driveDate}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          d.driveStatus === 'ACTIVE'
                            ? 'text-blue-700'
                            : d.driveStatus === 'COMPLETED'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }
                      >
                        {d.driveStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">Launch New Job Drive</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Company</label>
                <select
                  value={form.companyId}
                  onChange={(e) => setForm({ ...form, companyId: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Job Role</label>
                <input
                  required
                  value={form.jobRole}
                  onChange={(e) => setForm({ ...form, jobRole: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Min CGPA</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={form.minCgpa}
                  onChange={(e) => setForm({ ...form, minCgpa: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Max Backlogs</label>
                <input
                  type="number"
                  required
                  value={form.maxBacklogs}
                  onChange={(e) => setForm({ ...form, maxBacklogs: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Salary (LPA)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={form.salaryLpa}
                  onChange={(e) => setForm({ ...form, salaryLpa: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Drive Date</label>
                <input
                  type="date"
                  required
                  value={form.driveDate}
                  onChange={(e) => setForm({ ...form, driveDate: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">
                  Eligible Departments (comma-separated or ALL)
                </label>
                <input
                  required
                  value={form.eligibleDepartments}
                  onChange={(e) => setForm({ ...form, eligibleDepartments: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 border border-slate-200 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 bg-blue-600 text-white rounded-lg font-medium">
                  Launch Drive
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
