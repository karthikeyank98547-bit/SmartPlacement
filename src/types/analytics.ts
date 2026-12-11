export interface AnalyticsFiltersState {
  academicYear: string;
  graduationYear: string;
  department: string;
  companyId: string;
  jobRole: string;
  status: string;
  startDate: string;
  endDate: string;
  denominator: 'eligible' | 'graduating';
}

export interface FilterOptionsResponse {
  academicYears: string[];
  graduationYears: number[];
  departments: string[];
  companies: { id: number; name: string; industry: string; tier: string }[];
  jobRoles: string[];
  statuses: string[];
}

export interface OverviewResponse {
  totalStudents: {
    count: number;
    previousCount: number;
    changePercentage: number;
  };
  eligibleStudents: {
    count: number;
    eligibilityRate: number;
  };
  totalApplications: {
    count: number;
    breakdown: Record<string, number>;
  };
  selectedCandidates: {
    uniqueCount: number;
    totalOffers: number;
    multipleOffersCount: number;
  };
  placementPercentage: {
    percentage: number;
    denominatorValue: number;
    denominatorLabel: string;
    previousPercentage: number;
    deltaPercentagePoints: number;
  };
  salaryHighlight: {
    averageLpa: number;
    highestLpa: number;
  };
}

export interface PlacementTrendItem {
  monthKey: string;
  monthLabel: string;
  applications: number;
  shortlisted: number;
  selected: number;
}

export interface DepartmentPlacementItem {
  department: string;
  totalStudents: number;
  eligibleStudents: number;
  placedStudents: number;
  avgCgpa: number;
  avgSalaryLpa: number;
  placementPercentage: number;
  cohortPlacementPct: number;
}

export interface ApplicationStatusItem {
  status: string;
  count: number;
  percentage: number;
}

export interface CompanyPerformanceItem {
  companyId: number;
  companyName: string;
  industry: string;
  tier: string;
  jobRoles: string;
  totalApplications: number;
  shortlistedCandidates: number;
  selectedCandidates: number;
  selectionPercentage: number;
  avgPackageLpa: number;
  maxPackageLpa: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  chartData?: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface SalaryStatisticsResponse {
  averagePackageLpa: number;
  highestPackageLpa: number;
  lowestPackageLpa: number;
  totalOffers: number;
  companies: {
    companyId: number;
    companyName: string;
    avgPackageLpa: number;
    highestPackageLpa: number;
    offersCount: number;
  }[];
}

export interface EligibleStudentItem {
  id: number;
  rollNumber: string;
  fullName: string;
  email: string;
  department: string;
  graduationYear: number;
  academicYear: string;
  cgpa: number;
  activeBacklogs: number;
  placementStatus: string;
  eligibleDrivesCount: number;
  applicationsCount: number;
  offersCount: number;
}

export interface RecentActivityItem {
  id: number;
  studentName: string;
  rollNumber: string;
  department: string;
  companyName: string;
  jobRole: string;
  salaryLpa: number;
  status: string;
  updatedAt: string;
}

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'PLACEMENT_OFFICER' | 'RECRUITER' | 'STUDENT';
}
