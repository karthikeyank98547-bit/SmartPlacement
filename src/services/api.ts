import axios from 'axios';
import type {
  AnalyticsFiltersState,
  ApplicationStatusItem,
  AuthUser,
  CompanyPerformanceItem,
  DepartmentPlacementItem,
  EligibleStudentItem,
  FilterOptionsResponse,
  OverviewResponse,
  PaginatedResponse,
  PlacementTrendItem,
  RecentActivityItem,
  SalaryStatisticsResponse,
} from '../types/analytics';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartplacement_jwt');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function serializeFilters(filters: Partial<AnalyticsFiltersState>) {
  const params: Record<string, string | number> = {};
  if (filters.academicYear && filters.academicYear !== 'ALL') params.academicYear = filters.academicYear;
  if (filters.graduationYear && filters.graduationYear !== 'ALL') params.graduationYear = Number(filters.graduationYear);
  if (filters.department && filters.department !== 'ALL') params.department = filters.department;
  if (filters.companyId && filters.companyId !== 'ALL') params.companyId = Number(filters.companyId);
  if (filters.jobRole && filters.jobRole !== 'ALL') params.jobRole = filters.jobRole;
  if (filters.status && filters.status !== 'ALL') params.status = filters.status;
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;
  if (filters.denominator) params.denominator = filters.denominator;
  return params;
}

export const analyticsApi = {
  getFilterOptions: async () => {
    const { data } = await apiClient.get<FilterOptionsResponse>('/analytics/filters');
    return data;
  },
  getOverview: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<OverviewResponse>('/analytics/overview', {
      params: serializeFilters(filters),
    });
    return data;
  },
  getPlacementTrends: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<PlacementTrendItem[]>('/analytics/placement-trends', {
      params: serializeFilters(filters),
    });
    return data;
  },
  getDepartmentWise: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<DepartmentPlacementItem[]>('/analytics/department-wise', {
      params: serializeFilters(filters),
    });
    return data;
  },
  getApplicationStatus: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<ApplicationStatusItem[]>('/analytics/application-status', {
      params: serializeFilters(filters),
    });
    return data;
  },
  getCompanyPerformance: async (
    filters: AnalyticsFiltersState,
    opts: { search?: string; sortBy?: string; sortDir?: 'asc' | 'desc'; page?: number; pageSize?: number }
  ) => {
    const { data } = await apiClient.get<PaginatedResponse<CompanyPerformanceItem>>(
      '/analytics/company-performance',
      {
        params: {
          ...serializeFilters(filters),
          ...opts,
        },
      }
    );
    return data;
  },
  getSalaryStatistics: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<SalaryStatisticsResponse>('/analytics/salary-statistics', {
      params: serializeFilters(filters),
    });
    return data;
  },
  getEligibleStudents: async (
    filters: AnalyticsFiltersState,
    opts: { search?: string; sortBy?: string; sortDir?: 'asc' | 'desc'; page?: number; pageSize?: number }
  ) => {
    const { data } = await apiClient.get<PaginatedResponse<EligibleStudentItem>>(
      '/analytics/eligible-students',
      {
        params: {
          ...serializeFilters(filters),
          ...opts,
        },
      }
    );
    return data;
  },
  getRecentActivity: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get<RecentActivityItem[]>('/analytics/activity', {
      params: serializeFilters(filters),
    });
    return data;
  },
  downloadCsvReport: async (filters: AnalyticsFiltersState) => {
    const { data } = await apiClient.get('/analytics/export-csv', {
      params: serializeFilters(filters),
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `smartplacement-report-${filters.academicYear || 'all'}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const managementApi = {
  getStudents: async (params: Record<string, string | number | undefined>) => {
    const { data } = await apiClient.get('/students', { params });
    return data;
  },
  createStudent: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post('/students', payload);
    return data;
  },
  getCompanies: async () => {
    const { data } = await apiClient.get('/companies');
    return data;
  },
  createCompany: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post('/companies', payload);
    return data;
  },
  getDrives: async (params?: Record<string, string | undefined>) => {
    const { data } = await apiClient.get('/drives', { params });
    return data;
  },
  createDrive: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post('/drives', payload);
    return data;
  },
  getApplications: async (params: Record<string, string | number | undefined>) => {
    const { data } = await apiClient.get('/applications', { params });
    return data;
  },
  createApplication: async (studentId: number, jobDriveId: number) => {
    const { data } = await apiClient.post('/applications', { studentId, jobDriveId });
    return data;
  },
  updateApplicationStatus: async (applicationId: number, status: string) => {
    const { data } = await apiClient.patch(`/applications/${applicationId}/status`, { status });
    return data;
  },
  getInterviews: async (params?: Record<string, string | undefined>) => {
    const { data } = await apiClient.get('/interviews', { params });
    return data;
  },
  evaluateInterview: async (payload: {
    applicationId: number;
    roundId: number;
    resultStatus: string;
    score: number | null;
    notes: string;
  }) => {
    const { data } = await apiClient.post('/interviews/evaluate', payload);
    return data;
  },
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post<{ token: string; user: AuthUser }>('/auth/login', {
      email,
      password,
    });
    localStorage.setItem('smartplacement_jwt', data.token);
    return data.user;
  },
  me: async () => {
    const { data } = await apiClient.get<{ user: AuthUser }>('/auth/me');
    return data.user;
  },
};
