import React, { useEffect, useState } from 'react';
import { Building2, Globe, MapPin, Plus, X } from 'lucide-react';
import { managementApi } from '../services/api';

export const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    industry: 'Enterprise Software',
    tier: 'TIER_1',
    website: 'https://company.com',
    headquarters: 'Bengaluru',
    recruiterName: '',
    recruiterEmail: '',
  });
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await managementApi.getCompanies();
      setCompanies(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await managementApi.createCompany(form);
      setModalOpen(false);
      setForm({
        name: '',
        industry: 'Enterprise Software',
        tier: 'TIER_1',
        website: 'https://company.com',
        headquarters: 'Bengaluru',
        recruiterName: '',
        recruiterEmail: '',
      });
      load();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not add company');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Recruiting Partners</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Corporate relationships, assigned campus recruiters, and hiring output
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Company</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-base text-slate-900">{c.name}</h3>
                      <div className="text-xs text-slate-500">
                        {c.industry} · {c.tier.replace('_', ' ')}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    {c.maxPackageLpa} LPA
                  </span>
                </div>

                <div className="mt-4 text-xs text-slate-500 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{c.headquarters}</span>
                    <span className="mx-1">·</span>
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{c.website.replace(/^https?:\/\//, '')}</span>
                  </div>
                  <div>Lead Recruiter: {c.recruiterName}</div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <div className="text-slate-400">Drives</div>
                  <div className="font-semibold text-slate-900">{c.totalDrives}</div>
                </div>
                <div>
                  <div className="text-slate-400">Applicants</div>
                  <div className="font-semibold text-slate-900">{c.totalApplications}</div>
                </div>
                <div>
                  <div className="text-slate-400">Hired</div>
                  <div className="font-semibold text-emerald-700">{c.hiredStudents}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">Add Recruiting Partner</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Company Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Industry</label>
                <input
                  required
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tier</label>
                <select
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                >
                  <option value="DREAM">Dream</option>
                  <option value="TIER_1">Tier 1</option>
                  <option value="CORE">Core</option>
                  <option value="TIER_2">Tier 2</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Headquarters</label>
                <input
                  required
                  value={form.headquarters}
                  onChange={(e) => setForm({ ...form, headquarters: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Recruiter Name</label>
                <input
                  required
                  value={form.recruiterName}
                  onChange={(e) => setForm({ ...form, recruiterName: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Recruiter Email</label>
                <input
                  type="email"
                  required
                  value={form.recruiterEmail}
                  onChange={(e) => setForm({ ...form, recruiterEmail: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-200 rounded-lg"
                />
              </div>
              {error && <div className="sm:col-span-2 text-red-600 font-medium">{error}</div>}
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-4 border border-slate-200 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 bg-blue-600 text-white rounded-lg font-medium">
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
