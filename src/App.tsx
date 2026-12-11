import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { analyticsApi, managementApi } from './services/api';
import type {
  AnalyticsFiltersState,
  AuthUser,
  FilterOptionsResponse,
  RecentActivityItem,
} from './types/analytics';
import { LayoutShell } from './components/LayoutShell';
import { DashboardPage } from './pages/DashboardPage';
import { StudentsPage } from './pages/StudentsPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { JobDrivesPage } from './pages/JobDrivesPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { InterviewsPage } from './pages/InterviewsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const DEFAULT_FILTERS: AnalyticsFiltersState = {
  academicYear: '2026-27',
  graduationYear: 'ALL',
  department: 'ALL',
  companyId: 'ALL',
  jobRole: 'ALL',
  status: 'ALL',
  startDate: '',
  endDate: '',
  denominator: 'eligible',
};

export default function App() {
  const [filters, setFilters] = useState<AnalyticsFiltersState>(DEFAULT_FILTERS);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([]);
  const [liveStreamConnected, setLiveStreamConnected] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [liveEventTick, setLiveEventTick] = useState(0);
  const [currentUser, setCurrentUser] = useState<AuthUser>({
    id: 1,
    email: 'director@smartplacement.edu',
    fullName: 'Dr. Claire Vance',
    role: 'ADMIN',
  });

  useEffect(() => {
    analyticsApi.getFilterOptions().then(setFilterOptions).catch(() => {});
    managementApi.me().then(setCurrentUser).catch(() => {});
  }, []);

  useEffect(() => {
    analyticsApi.getRecentActivity(filters).then(setRecentActivity).catch(() => {});
  }, [filters, liveEventTick]);

  // Server-Sent Events (SSE) subscription for real-time recruitment updates
  useEffect(() => {
    const es = new EventSource('/api/analytics/stream');

    es.addEventListener('connected', (ev: MessageEvent) => {
      setLiveStreamConnected(true);
      try {
        const data = JSON.parse(ev.data);
        if (data.ts) setLastUpdatedAt(data.ts);
      } catch {
        setLastUpdatedAt(new Date().toISOString());
      }
    });

    es.addEventListener('analytics-update', (ev: MessageEvent) => {
      try {
        const data = JSON.parse(ev.data);
        setLastUpdatedAt(data.timestamp || new Date().toISOString());
      } catch {
        setLastUpdatedAt(new Date().toISOString());
      }
      setLiveEventTick((t) => t + 1);
    });

    es.onerror = () => {
      setLiveStreamConnected(false);
    };

    return () => {
      es.close();
    };
  }, []);

  const handleFilterChange = (patch: Partial<AnalyticsFiltersState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setGlobalSearch('');
  };

  return (
    <BrowserRouter>
      <LayoutShell
        academicYear={filters.academicYear}
        academicYears={filterOptions?.academicYears || ['2026-27', '2025-26']}
        onAcademicYearChange={(academicYear) => handleFilterChange({ academicYear })}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        recentActivity={recentActivity}
        liveStreamConnected={liveStreamConnected}
        lastUpdatedAt={lastUpdatedAt}
        currentUser={currentUser}
        onUserChange={setCurrentUser}
      >
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                globalSearch={globalSearch}
                liveEventTick={liveEventTick}
              />
            }
          />
          <Route
            path="/analytics"
            element={
              <DashboardPage
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                globalSearch={globalSearch}
                liveEventTick={liveEventTick}
                title="Placement Analytics"
                subtitle="Deep-dive SQL recruitment conversion, department metrics, and compensation trends"
              />
            }
          />
          <Route
            path="/students"
            element={<StudentsPage filters={filters} globalSearch={globalSearch} />}
          />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/drives" element={<JobDrivesPage filters={filters} />} />
          <Route
            path="/applications"
            element={<ApplicationsPage filters={filters} globalSearch={globalSearch} />}
          />
          <Route path="/interviews" element={<InterviewsPage filters={filters} />} />
          <Route path="/reports" element={<ReportsPage filters={filters} />} />
          <Route
            path="/settings"
            element={
              <SettingsPage
                currentUser={currentUser}
                liveStreamConnected={liveStreamConnected}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </LayoutShell>
    </BrowserRouter>
  );
}
