import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type {
  ApplicationStatusItem,
  CompanyPerformanceItem,
  DepartmentPlacementItem,
  PlacementTrendItem,
  SalaryStatisticsResponse,
} from '../types/analytics';

interface AnalyticsChartsProps {
  trends: PlacementTrendItem[];
  departments: DepartmentPlacementItem[];
  statuses: ApplicationStatusItem[];
  companyChartData: CompanyPerformanceItem[];
  salaryStats: SalaryStatisticsResponse | null;
  loading: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  Applied: '#2563EB',
  Shortlisted: '#6D28D9',
  Interview: '#D97706',
  Selected: '#16A34A',
  Rejected: '#DC2626',
  Withdrawn: '#64748B',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: '10px',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
  fontSize: '12px',
  color: '#0F172A',
};

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  trends,
  departments,
  statuses,
  companyChartData,
  salaryStats,
  loading,
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-80 animate-pulse">
            <div className="h-4 w-48 bg-slate-200 rounded mb-4" />
            <div className="h-60 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* A. Placement Trend Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Placement Trend Over Time
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Monthly applications vs shortlisted vs selected candidates
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          {trends.length === 0 ? (
            <EmptyChartState message="No monthly application records match the current filters." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="shortlisted"
                  name="Shortlisted"
                  stroke="#6D28D9"
                  strokeWidth={2.2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="selected"
                  name="Selected"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* B. Department-wise Placement Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Department-wise Placement Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total cohort vs placed students across engineering departments
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          {departments.length === 0 ? (
            <EmptyChartState message="No department metrics available for selected filters." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departments} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="totalStudents" name="Total Students" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="placedStudents" name="Placed Students" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* C. Application Status Distribution (Doughnut Chart) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Application Status Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pipeline breakdown across all 6 recruitment stages
            </p>
          </div>
        </div>
        <div className="h-72 w-full grid grid-cols-1 sm:grid-cols-5 items-center gap-4">
          <div className="sm:col-span-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statuses}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={2}
                >
                  {statuses.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#64748B'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="sm:col-span-2 space-y-2.5">
            {statuses.map((s) => (
              <div key={s.status} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[s.status] || '#64748B' }}
                  />
                  <span className="text-slate-700 font-medium truncate">{s.status}</span>
                </div>
                <span className="font-mono tabular-nums text-slate-900 font-medium shrink-0">
                  {s.count} ({s.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* D. Company-wise Recruitment Analytics (Horizontal Bar Chart) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Company-wise Recruitment Funnel
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Applications, shortlisted candidates, and final selections by recruiter
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          {companyChartData.length === 0 ? (
            <EmptyChartState message="No company recruitment drives match the selected filters." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={companyChartData.slice(0, 7)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#E2E8F0' }} />
                <YAxis
                  type="category"
                  dataKey="companyName"
                  width={105}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="totalApplications" name="Applications" fill="#93C5FD" radius={[0, 3, 3, 0]} />
                <Bar dataKey="shortlistedCandidates" name="Shortlisted" fill="#6D28D9" radius={[0, 3, 3, 0]} />
                <Bar dataKey="selectedCandidates" name="Selected" fill="#16A34A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* E. Salary Package Analytics */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Salary Package Analytics (LPA)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Company-wise average vs highest CTC packages offered
            </p>
          </div>
          {salaryStats && (
            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-slate-400">Avg CTC </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {salaryStats.averagePackageLpa.toFixed(1)} LPA
                </span>
              </div>
              <div>
                <span className="text-slate-400">Highest </span>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {salaryStats.highestPackageLpa.toFixed(1)} LPA
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="h-72 w-full">
          {!salaryStats || salaryStats.companies.length === 0 ? (
            <EmptyChartState message="No salary package data for selected filters." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salaryStats.companies.slice(0, 8)} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="companyName"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} unit="L" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgPackageLpa" name="Avg Package (LPA)" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="highestPackageLpa" name="Highest Package (LPA)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* F. Placement Performance (Eligible vs Placed & Department Placement %) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Department Placement Performance
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Eligible vs placed students with department-wise placement percentage
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          {departments.length === 0 ? (
            <EmptyChartState message="No placement performance metrics match the current filters." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={departments} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 12, fill: '#6D28D9' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar yAxisId="left" dataKey="eligibleStudents" name="Eligible Students" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="left" dataKey="placedStudents" name="Placed Students" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="placementPercentage"
                  name="Placement % (of Eligible)"
                  stroke="#6D28D9"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
};

const EmptyChartState: React.FC<{ message: string }> = ({ message }) => (
  <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500 px-6 text-center">
    {message}
  </div>
);
