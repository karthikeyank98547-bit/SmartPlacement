import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { analyticsApi } from '../services/api';
import type {
  AnalyticsFiltersState,
  ApplicationStatusItem,
  CompanyPerformanceItem,
  DepartmentPlacementItem,
  FilterOptionsResponse,
  OverviewResponse,
  PlacementTrendItem,
  RecentActivityItem,
  SalaryStatisticsResponse,
} from '../types/analytics';
import { KpiCards } from '../components/KpiCards';
import { FilterToolbar } from '../components/FilterToolbar';
import { AnalyticsCharts } from '../components/AnalyticsCharts';
import { CompanyPerformanceTable } from '../components/CompanyPerformanceTable';
import { RecentActivityList } from '../components/RecentActivityList';

interface DashboardPageProps {
  filters: AnalyticsFiltersState;
  filterOptions: FilterOptionsResponse | null;
  onFilterChange: (patch: Partial<AnalyticsFiltersState>) => void;
  onResetFilters: () => void;
  globalSearch: string;
  liveEventTick: number;
  title?: string;
  subtitle?: string;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  filters,
  filterOptions,
  onFilterChange,
  onResetFilters,
  globalSearch,
  liveEventTick,
  title = 'Placement Analytics Overview',
  subtitle = 'Real-time insights into campus recruitment performance',
}) => {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [trends, setTrends] = useState<PlacementTrendItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentPlacementItem[]>([]);
  const [statuses, setStatuses] = useState<ApplicationStatusItem[]>([]);
  const [companyPerf, setCompanyPerf] = useState<{
    chartData: CompanyPerformanceItem[];
    items: CompanyPerformanceItem[];
    pagination: { page: number; pageSize: number; totalCount: number; totalPages: number };
  }>({
    chartData: [],
    items: [],
    pagination: { page: 1, pageSize: 8, totalCount: 0, totalPages: 1 },
  });
  const [salaryStats, setSalaryStats] = useState<SalaryStatisticsResponse | null>(null);
  const [activity, setActivity] = useState<RecentActivityItem[]>([]);

  const [tableSearch, setTableSearch] = useState('');
  const [sortBy, setSortBy] = useState('totalApplications');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveSearch = tableSearch || globalSearch;

  const fetchAllAnalytics = useCallback(
    async (isManualRefresh = false) => {
      try {
        if (isManualRefresh) setRefreshing(true);
        setError(null);

        const [ov, tr, dept, st, comp, sal, act] = await Promise.all([
          analyticsApi.getOverview(filters),
          analyticsApi.getPlacementTrends(filters),
          analyticsApi.getDepartmentWise(filters),
          analyticsApi.getApplicationStatus(filters),
          analyticsApi.getCompanyPerformance(filters, {
            search: effectiveSearch,
            sortBy,
            sortDir,
            page,
            pageSize: 8,
          }),
          analyticsApi.getSalaryStatistics(filters),
          analyticsApi.getRecentActivity(filters),
        ]);

        setOverview(ov);
        setTrends(tr);
        setDepartments(dept);
        setStatuses(st);
        setCompanyPerf({
          chartData: comp.chartData || comp.items,
          items: comp.items,
          pagination: comp.pagination,
        });
        setSalaryStats(sal);
        setActivity(act);
      } catch (err: any) {
        setError(err?.response?.data?.error || 'Unable to load placement analytics from the server.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, effectiveSearch, sortBy, sortDir, page]
  );

  useEffect(() => {
    fetchAllAnalytics(false);
  }, [fetchAllAnalytics, liveEventTick]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleDownloadExecutiveReport = () => {
    if (!overview) return;
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>SmartPlacement Analytics Report (${filters.academicYear})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 36px; max-width: 960px; margin: 0 auto; }
    h1 { margin: 0 0 4px; font-size: 24px; }
    p.sub { color: #475569; margin: 0 0 24px; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 28px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .label { font-size: 11px; color: #64748b; }
    .val { font-size: 20px; font-weight: 700; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <h1>SmartPlacement — Campus Recruitment Analytics Report</h1>
  <p class="sub">Academic Cycle: ${filters.academicYear} · Department: ${filters.department} · Generated ${new Date().toLocaleString()}</p>
  <div class="grid">
    <div class="card"><div class="label">Total Students</div><div class="val">${overview.totalStudents.count}</div></div>
    <div class="card"><div class="label">Eligible Students</div><div class="val">${overview.eligibleStudents.count}</div></div>
    <div class="card"><div class="label">Total Applications</div><div class="val">${overview.totalApplications.count}</div></div>
    <div class="card"><div class="label">Unique Selected</div><div class="val">${overview.selectedCandidates.uniqueCount}</div></div>
    <div class="card"><div class="label">Placement Rate</div><div class="val">${overview.placementPercentage.percentage}%</div></div>
  </div>
  <h3>Department Performance Summary</h3>
  <table>
    <thead><tr><th>Department</th><th class="num">Total</th><th class="num">Eligible</th><th class="num">Placed</th><th class="num">Placement %</th><th class="num">Avg CTC</th></tr></thead>
    <tbody>
      ${departments
        .map(
          (d) =>
            `<tr><td>${d.department}</td><td class="num">${d.totalStudents}</td><td class="num">${d.eligibleStudents}</td><td class="num">${d.placedStudents}</td><td class="num">${d.placementPercentage}%</td><td class="num">${d.avgSalaryLpa} LPA</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartplacement-executive-report-${filters.academicYear}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        {overview && (
          <div className="text-xs text-slate-500 tabular-nums">
            Avg Offer <span className="font-semibold text-slate-900">{overview.salaryHighlight.averageLpa.toFixed(1)} LPA</span>
            <span className="mx-2 text-slate-300">·</span>
            Highest Offer <span className="font-semibold text-blue-700">{overview.salaryHighlight.highestLpa.toFixed(1)} LPA</span>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAllAnalytics(true)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <FilterToolbar
        filters={filters}
        options={filterOptions}
        onChange={(patch) => {
          onFilterChange(patch);
          setPage(1);
        }}
        onReset={() => {
          onResetFilters();
          setTableSearch('');
          setPage(1);
        }}
        onRefresh={() => fetchAllAnalytics(true)}
        onExportCsv={() => analyticsApi.downloadCsvReport(filters)}
        onDownloadReport={handleDownloadExecutiveReport}
        refreshing={refreshing}
      />

      {/* Five KPI Cards */}
      <KpiCards overview={overview} loading={loading} />

      {/* Six Interactive Recharts Visualizations */}
      <AnalyticsCharts
        trends={trends}
        departments={departments}
        statuses={statuses}
        companyChartData={companyPerf.chartData}
        salaryStats={salaryStats}
        loading={loading}
      />

      {/* Bottom Split: Company Recruitment Table + Recent Placement Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2">
          <CompanyPerformanceTable
            items={companyPerf.items}
            pagination={companyPerf.pagination}
            search={tableSearch}
            onSearchChange={(val) => {
              setTableSearch(val);
              setPage(1);
            }}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
            onPageChange={setPage}
            loading={loading}
          />
        </div>
        <div className="xl:col-span-1">
          <RecentActivityList items={activity} loading={loading} />
        </div>
      </div>
    </div>
  );
};
