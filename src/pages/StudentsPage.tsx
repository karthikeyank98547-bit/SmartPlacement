import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, UserCheck, Users, X } from 'lucide-react';
import { analyticsApi, managementApi } from '../services/api';
import type { AnalyticsFiltersState, EligibleStudentItem } from '../types/analytics';

interface StudentsPageProps {
  filters: AnalyticsFiltersState;
  globalSearch: string;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({ filters, globalSearch }) => {
  const [tab, setTab] = useState<'all' | 'eligible'>('all');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState(filters.department || 'ALL');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<any[]>([]);
  const [eligibleRows, setEligibleRows] = useState<EligibleStudentItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 12, totalCount: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    rollNumber: '',
    fullName: '',
    email: '',
    department: 'CSE',
    graduationYear: 2027,
    academicYear: '2026-27',
    cgpa: 8.2,
    activeBacklogs: 0,
    phone: '+91-9845012345',
  });
  const [formError, setFormError] = useState('');

  const effectiveSearch = search || globalSearch;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'all') {
        const res = await managementApi.getStudents({
          search: effectiveSearch,
          department,
          academicYear: filters.academicYear,
          page,
          pageSize: 12,
        });
        setRows(res.items);
        setPagination(res.pagination);
      } else {
        const res = await analyticsApi.getEligibleStudents(
          { ...filters, department },
          { search: effectiveSearch, page, pageSize: 12, sortBy: 'cgpa', sortDir: 'desc' }
        );
        setEligibleRows(res.items);
        setPagination(res.pagination);
      }
    } finally {
      setLoading(false);
    }
  }, [tab, effectiveSearch, department, filters, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      await managementApi.createStudent(form);
      setModalOpen(false);
      setForm({
        rollNumber: '',
        fullName: '',
        email: '',
        department: 'CSE',
        graduationYear: 2027,
        academicYear: '2026-27',
        cgpa: 8.2,
        activeBacklogs: 0,
        phone: '+91-9845012345',
      });
      loadData();
    } catch (err: any) {
      setFormError(err?.response?.data?.error || 'Could not register student');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Student Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Cohort profiles, academic eligibility evaluation, and placement status
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Student</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
              tab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>All Students</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('eligible');
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
              tab === 'eligible' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Eligible Students (Dynamic SQL)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
          >
            <option value="ALL">All Departments</option>
            {['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil'].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or roll number..."
              className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">CGPA</th>
                <th className="px-4 py-3 text-right">Backlogs</th>
                <th className="px-4 py-3 text-right">
                  {tab === 'eligible' ? 'Eligible Drives' : 'Applications'}
                </th>
                <th className="px-4 py-3 text-right">Offers</th>
                <th className="px-4 py-3">Placement Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    Loading student records...
                  </td>
                </tr>
              ) : (tab === 'all' ? rows : eligibleRows).length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    No students match the selected criteria.
                  </td>
                </tr>
              ) : (
                (tab === 'all' ? rows : eligibleRows).map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {st.rollNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{st.fullName}</div>
                      <div className="text-xs text-slate-500">{st.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{st.department}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {Number(st.cgpa).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {st.activeBacklogs}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {tab === 'eligible' ? st.eligibleDrivesCount : st.applicationsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {st.offersCount}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          st.placementStatus === 'PLACED' ? 'text-emerald-700' : 'text-slate-500'
                        }
                      >
                        {st.placementStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Page {pagination.page} of {pagination.totalPages} · {pagination.totalCount} students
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Register New Student
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Roll Number</label>
                <input
                  required
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                  placeholder="2027CSE901"
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Anirudh Nair"
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Campus Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="anirudh.nair@campus.edu"
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Department</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                >
                  {['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Academic Year</label>
                <select
                  value={form.academicYear}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      academicYear: e.target.value,
                      graduationYear: e.target.value === '2026-27' ? 2027 : 2026,
                    })
                  }
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                >
                  <option value="2026-27">2026-27</option>
                  <option value="2025-26">2025-26</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">CGPA (0 - 10)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  required
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Active Backlogs</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.activeBacklogs}
                  onChange={(e) => setForm({ ...form, activeBacklogs: Number(e.target.value) })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              {formError && <div className="sm:col-span-2 text-red-600 font-medium">{formError}</div>}
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 border border-slate-200 rounded-lg text-slate-700"
                >
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 bg-blue-600 text-white rounded-lg font-medium">
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
