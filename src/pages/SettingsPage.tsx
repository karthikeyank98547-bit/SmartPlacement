import React from 'react';
import { Database, Server, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../types/analytics';

export const SettingsPage: React.FC<{
  currentUser: AuthUser;
  liveStreamConnected: boolean;
}> = ({ currentUser, liveStreamConnected }) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">System Settings &amp; Architecture</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Security role configuration, live database analytics engine, and Spring Boot + MySQL deployment blueprint
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          <h2 className="font-display text-base font-semibold text-slate-900">Active Session &amp; RBAC</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-slate-500">Authenticated User</div>
            <div className="font-semibold text-slate-900 mt-1">{currentUser.fullName}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-slate-500">Assigned Role</div>
            <div className="font-semibold text-blue-700 mt-1">{currentUser.role}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-slate-500">Real-Time SSE Stream</div>
            <div className={`font-semibold mt-1 ${liveStreamConnected ? 'text-emerald-700' : 'text-amber-700'}`}>
              {liveStreamConnected ? 'Connected (/api/analytics/stream)' : 'Reconnecting'}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-violet-700" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Normalized Relational Schema (12 Tables)
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          All dashboard KPIs, eligibility rules, and charts execute SQL JOINs, GROUP BY, HAVING, COUNT(DISTINCT student_id), and NULLIF() division guards across:
          <span className="font-mono text-slate-800 block mt-2">
            users · students · companies · recruiters · job_drives · applications · interview_rounds · interview_results · offers · skills · student_skills · job_skills
          </span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Server className="w-5 h-5 text-slate-700" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Spring Boot 3 + MySQL 8+ Backend Package
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          A complete Java 17 Spring Boot layered codebase (<span className="font-mono">controller/</span>,{' '}
          <span className="font-mono">service/</span>, <span className="font-mono">repository/</span>,{' '}
          <span className="font-mono">entity/</span>, <span className="font-mono">dto/</span>,{' '}
          <span className="font-mono">config/</span>, <span className="font-mono">exception/</span>) and MySQL 8+ DDL with stored procedures and views is included under <span className="font-mono">/spring-boot-backend</span>.
        </p>
      </div>
    </div>
  );
};
