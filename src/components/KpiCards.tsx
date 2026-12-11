import React from 'react';
import {
  Users,
  UserCheck,
  FileText,
  Award,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type { OverviewResponse } from '../types/analytics';

interface KpiCardsProps {
  overview: OverviewResponse | null;
  loading: boolean;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ overview, loading }) => {
  if (loading || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
            <div className="h-4 w-24 bg-slate-200 rounded mb-3" />
            <div className="h-8 w-20 bg-slate-200 rounded mb-3" />
            <div className="h-3 w-32 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const studentDelta = overview.totalStudents.changePercentage;
  const studentUp = studentDelta >= 0;

  const placementDelta = overview.placementPercentage.deltaPercentagePoints;
  const placementUp = placementDelta >= 0;

  const breakdown = overview.totalApplications.breakdown;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* 1. Total Students */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500">Total Students</span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
          {overview.totalStudents.count.toLocaleString()}
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          {studentUp ? (
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 text-red-600 shrink-0" />
          )}
          <span className={`font-medium tabular-nums ${studentUp ? 'text-emerald-700' : 'text-red-700'}`}>
            {studentUp ? '+' : ''}
            {studentDelta}%
          </span>
          <span className="text-slate-400">vs prior cycle</span>
        </div>
      </div>

      {/* 2. Eligible Students */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500">Eligible Students</span>
          <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
          {overview.eligibleStudents.count.toLocaleString()}
        </div>
        <div className="mt-2.5 text-xs text-slate-500 tabular-nums">
          <span className="font-medium text-slate-700">{overview.eligibleStudents.eligibilityRate}%</span> of cohort meets CGPA &amp; backlog rules
        </div>
      </div>

      {/* 3. Total Applications */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500">Total Applications</span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
          {overview.totalApplications.count.toLocaleString()}
        </div>
        <div className="mt-2.5 text-xs text-slate-500 tabular-nums truncate">
          {breakdown.Shortlisted ?? 0} Shortlisted · {breakdown.Interview ?? 0} Interview · {breakdown.Selected ?? 0} Selected
        </div>
      </div>

      {/* 4. Selected Candidates */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500">Selected Candidates</span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
          {overview.selectedCandidates.uniqueCount.toLocaleString()}
        </div>
        <div className="mt-2.5 text-xs text-slate-500 tabular-nums">
          Unique placed · <span className="font-medium text-slate-700">{overview.selectedCandidates.totalOffers}</span> total offers
        </div>
      </div>

      {/* 5. Placement Percentage */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-500">Placement Rate</span>
          <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
          {overview.placementPercentage.percentage.toFixed(1)}%
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-500 truncate">
            Base: {overview.placementPercentage.denominatorLabel} ({overview.placementPercentage.denominatorValue})
          </span>
          <span className={`font-medium tabular-nums ml-1 shrink-0 ${placementUp ? 'text-emerald-700' : 'text-amber-700'}`}>
            {placementUp ? '+' : ''}
            {placementDelta}pp
          </span>
        </div>
      </div>
    </div>
  );
};
