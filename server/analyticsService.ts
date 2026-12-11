import { db } from './database';

export interface AnalyticsFilters {
  academicYear?: string;
  graduationYear?: number;
  department?: string;
  companyId?: number;
  jobRole?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  denominator?: 'eligible' | 'graduating';
}

interface QueryConditions {
  studentWhere: string[];
  driveWhere: string[];
  appWhere: string[];
  studentParams: Record<string, string | number>;
  driveParams: Record<string, string | number>;
  appParams: Record<string, string | number>;
}

function buildFilterClauses(filters: AnalyticsFilters): QueryConditions {
  const studentWhere: string[] = [];
  const driveWhere: string[] = [];
  const appWhere: string[] = [];

  const studentParams: Record<string, string | number> = {};
  const driveParams: Record<string, string | number> = {};
  const appParams: Record<string, string | number> = {};

  if (filters.academicYear && filters.academicYear !== 'ALL') {
    studentWhere.push('s.academic_year = @academicYear');
    driveWhere.push('jd.academic_year = @academicYear');
    studentParams.academicYear = filters.academicYear;
    driveParams.academicYear = filters.academicYear;
    appParams.academicYear = filters.academicYear;
  }

  if (filters.graduationYear) {
    studentWhere.push('s.graduation_year = @graduationYear');
    driveWhere.push('jd.graduation_year = @graduationYear');
    studentParams.graduationYear = filters.graduationYear;
    driveParams.graduationYear = filters.graduationYear;
    appParams.graduationYear = filters.graduationYear;
  }

  if (filters.department && filters.department !== 'ALL') {
    studentWhere.push('s.department = @department');
    driveWhere.push(
      "(jd.eligible_departments = 'ALL' OR instr(',' || jd.eligible_departments || ',', ',' || @department || ',') > 0)"
    );
    studentParams.department = filters.department;
    driveParams.department = filters.department;
    appParams.department = filters.department;
  }

  if (filters.companyId) {
    driveWhere.push('jd.company_id = @companyId');
    driveParams.companyId = filters.companyId;
    appParams.companyId = filters.companyId;
  }

  if (filters.jobRole && filters.jobRole !== 'ALL') {
    driveWhere.push('jd.job_role = @jobRole');
    driveParams.jobRole = filters.jobRole;
    appParams.jobRole = filters.jobRole;
  }

  if (filters.status && filters.status !== 'ALL') {
    appWhere.push('a.status = @status');
    appParams.status = filters.status;
  }

  if (filters.startDate) {
    appWhere.push('date(a.applied_at) >= date(@startDate)');
    appParams.startDate = filters.startDate;
  }

  if (filters.endDate) {
    appWhere.push('date(a.applied_at) <= date(@endDate)');
    appParams.endDate = filters.endDate;
  }

  return { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams };
}

function joinClauses(clauses: string[]): string {
  return clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
}

export function getFilterOptions() {
  const academicYears = db
    .prepare('SELECT DISTINCT academic_year FROM students ORDER BY academic_year DESC')
    .all() as { academic_year: string }[];
  const graduationYears = db
    .prepare('SELECT DISTINCT graduation_year FROM students ORDER BY graduation_year DESC')
    .all() as { graduation_year: number }[];
  const departments = ['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil'];
  const companies = db
    .prepare('SELECT id, name, industry, tier FROM companies ORDER BY name ASC')
    .all() as { id: number; name: string; industry: string; tier: string }[];
  const jobRoles = db
    .prepare('SELECT DISTINCT job_role FROM job_drives ORDER BY job_role ASC')
    .all() as { job_role: string }[];
  const statuses = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn'];

  return {
    academicYears: academicYears.map((r) => r.academic_year),
    graduationYears: graduationYears.map((r) => r.graduation_year),
    departments,
    companies,
    jobRoles: jobRoles.map((r) => r.job_role),
    statuses,
  };
}

export function getOverview(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);

  // 1. Total Registered Students
  const totalStudentsRow = db
    .prepare(`SELECT COUNT(DISTINCT s.id) AS total FROM students s ${joinClauses(studentWhere)}`)
    .get(studentParams) as { total: number };

  // Previous period comparison (compare 2026-27 against 2025-26 when filtering 2026-27 or ALL)
  const prevAcademicYear = filters.academicYear === '2025-26' ? '2024-25' : '2025-26';
  const prevStudentsWhere = studentWhere.filter((c) => !c.includes('academic_year') && !c.includes('graduation_year'));
  prevStudentsWhere.push('s.academic_year = @prevAcademicYear');
  const prevStudentsParams: Record<string, string | number> = { ...studentParams, prevAcademicYear };
  delete prevStudentsParams.academicYear;
  delete prevStudentsParams.graduationYear;

  const prevTotalStudentsRow = db
    .prepare(`SELECT COUNT(DISTINCT s.id) AS total FROM students s ${joinClauses(prevStudentsWhere)}`)
    .get(prevStudentsParams) as { total: number };

  const studentChangePct =
    prevTotalStudentsRow.total > 0
      ? Number(
          (((totalStudentsRow.total - prevTotalStudentsRow.total) * 100.0) / prevTotalStudentsRow.total).toFixed(1)
        )
      : 0;

  // 2. Dynamic Eligible Students using JOINs against job_drives criteria
  const eligConditions = [
    ...studentWhere,
    ...driveWhere,
    "jd.drive_status IN ('ACTIVE', 'COMPLETED')",
  ];
  const eligParams = { ...studentParams, ...driveParams };
  const eligibleRow = db
    .prepare(
      `SELECT COUNT(DISTINCT s.id) AS eligible_count
       FROM students s
       JOIN job_drives jd
         ON s.graduation_year = jd.graduation_year
        AND s.cgpa >= jd.min_cgpa
        AND s.active_backlogs <= jd.max_backlogs
        AND (jd.eligible_departments = 'ALL' OR instr(',' || jd.eligible_departments || ',', ',' || s.department || ',') > 0)
       ${joinClauses(eligConditions)}`
    )
    .get(eligParams) as { eligible_count: number };

  // 3. Total Applications & Status Breakdown
  const appAllConditions = [...studentWhere, ...driveWhere, ...appWhere];
  const appAllParams = { ...studentParams, ...driveParams, ...appParams };
  const appStatsRow = db
    .prepare(
      `SELECT
         COUNT(a.id) AS total_applications,
         COUNT(CASE WHEN a.status = 'Applied' THEN 1 END) AS applied_count,
         COUNT(CASE WHEN a.status = 'Shortlisted' THEN 1 END) AS shortlisted_count,
         COUNT(CASE WHEN a.status = 'Interview' THEN 1 END) AS interview_count,
         COUNT(CASE WHEN a.status = 'Selected' THEN 1 END) AS selected_app_count,
         COUNT(CASE WHEN a.status = 'Rejected' THEN 1 END) AS rejected_count,
         COUNT(CASE WHEN a.status = 'Withdrawn' THEN 1 END) AS withdrawn_count
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       ${joinClauses(appAllConditions)}`
    )
    .get(appAllParams) as {
      total_applications: number;
      applied_count: number;
      shortlisted_count: number;
      interview_count: number;
      selected_app_count: number;
      rejected_count: number;
      withdrawn_count: number;
    };

  // 4. Unique Selected Candidates (avoiding duplicate counting for multiple offers)
  const selectedConditions = [...studentWhere, ...driveWhere, ...appWhere, "a.status = 'Selected'"];
  const selectedRow = db
    .prepare(
      `SELECT
         COUNT(DISTINCT a.student_id) AS unique_selected_students,
         COUNT(o.id) AS total_offers_issued,
         ROUND(AVG(o.salary_lpa), 2) AS avg_salary_lpa,
         MAX(o.salary_lpa) AS highest_salary_lpa
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       LEFT JOIN offers o ON o.application_id = a.id
       ${joinClauses(selectedConditions)}`
    )
    .get(appAllParams) as {
      unique_selected_students: number;
      total_offers_issued: number;
      avg_salary_lpa: number | null;
      highest_salary_lpa: number | null;
    };

  // 5. Placement Percentage with NULLIF() division-by-zero protection
  const useGraduating = filters.denominator === 'graduating';
  const denominatorValue = useGraduating ? totalStudentsRow.total : eligibleRow.eligible_count;
  const denominatorLabel = useGraduating ? 'Graduating Cohort' : 'Eligible Students';

  const placementPctRow = db
    .prepare(
      `SELECT ROUND((@selected * 100.0) / NULLIF(@denom, 0), 2) AS placement_percentage`
    )
    .get({
      selected: selectedRow.unique_selected_students,
      denom: denominatorValue,
    }) as { placement_percentage: number | null };

  // Previous cycle placement rate comparison
  const prevPlacedRow = db
    .prepare(
      `SELECT
         COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS prev_placed,
         COUNT(DISTINCT s.id) AS prev_total
       FROM students s
       LEFT JOIN applications a ON a.student_id = s.id
       WHERE s.academic_year = @prevAcademicYear`
    )
    .get({ prevAcademicYear }) as { prev_placed: number; prev_total: number };

  const prevPlacementPct =
    prevPlacedRow.prev_total > 0
      ? Number(((prevPlacedRow.prev_placed * 100.0) / prevPlacedRow.prev_total).toFixed(1))
      : 0;
  const currentPlacementPct = placementPctRow.placement_percentage ?? 0;

  return {
    totalStudents: {
      count: totalStudentsRow.total,
      previousCount: prevTotalStudentsRow.total,
      changePercentage: studentChangePct,
    },
    eligibleStudents: {
      count: eligibleRow.eligible_count,
      eligibilityRate:
        totalStudentsRow.total > 0
          ? Number(((eligibleRow.eligible_count * 100.0) / totalStudentsRow.total).toFixed(1))
          : 0,
    },
    totalApplications: {
      count: appStatsRow.total_applications,
      breakdown: {
        Applied: appStatsRow.applied_count,
        Shortlisted: appStatsRow.shortlisted_count,
        Interview: appStatsRow.interview_count,
        Selected: appStatsRow.selected_app_count,
        Rejected: appStatsRow.rejected_count,
        Withdrawn: appStatsRow.withdrawn_count,
      },
    },
    selectedCandidates: {
      uniqueCount: selectedRow.unique_selected_students,
      totalOffers: selectedRow.total_offers_issued,
      multipleOffersCount: Math.max(
        0,
        selectedRow.total_offers_issued - selectedRow.unique_selected_students
      ),
    },
    placementPercentage: {
      percentage: currentPlacementPct,
      denominatorValue,
      denominatorLabel,
      previousPercentage: prevPlacementPct,
      deltaPercentagePoints: Number((currentPlacementPct - prevPlacementPct).toFixed(1)),
    },
    salaryHighlight: {
      averageLpa: selectedRow.avg_salary_lpa ?? 0,
      highestLpa: selectedRow.highest_salary_lpa ?? 0,
    },
  };
}

export function getPlacementTrends(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);
  const allConditions = [...studentWhere, ...driveWhere, ...appWhere];
  const params = { ...studentParams, ...driveParams, ...appParams };

  const rows = db
    .prepare(
      `SELECT
         strftime('%Y-%m', a.applied_at) AS month_key,
         COUNT(a.id) AS applications,
         COUNT(CASE WHEN a.status IN ('Shortlisted', 'Interview', 'Selected') THEN 1 END) AS shortlisted,
         COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS selected
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       ${joinClauses(allConditions)}
       GROUP BY strftime('%Y-%m', a.applied_at)
       ORDER BY month_key ASC`
    )
    .all(params) as {
      month_key: string;
      applications: number;
      shortlisted: number;
      selected: number;
    }[];

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return rows.map((r) => {
    const [yr, mo] = r.month_key.split('-');
    const label = `${monthNames[Number(mo) - 1]} ${yr.slice(2)}`;
    return {
      monthKey: r.month_key,
      monthLabel: label,
      applications: r.applications,
      shortlisted: r.shortlisted,
      selected: r.selected,
    };
  });
}

export function getDepartmentWise(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);

  // Base cohort per department
  const cohortParams = { ...studentParams };
  const cohortRows = db
    .prepare(
      `SELECT
         s.department,
         COUNT(DISTINCT s.id) AS total_students,
         ROUND(AVG(s.cgpa), 2) AS avg_cgpa
       FROM students s
       ${joinClauses(studentWhere)}
       GROUP BY s.department`
    )
    .all(cohortParams) as { department: string; total_students: number; avg_cgpa: number }[];

  // Eligible per department
  const eligConditions = [
    ...studentWhere,
    ...driveWhere,
    "jd.drive_status IN ('ACTIVE', 'COMPLETED')",
  ];
  const eligRows = db
    .prepare(
      `SELECT
         s.department,
         COUNT(DISTINCT s.id) AS eligible_students
       FROM students s
       JOIN job_drives jd
         ON s.graduation_year = jd.graduation_year
        AND s.cgpa >= jd.min_cgpa
        AND s.active_backlogs <= jd.max_backlogs
        AND (jd.eligible_departments = 'ALL' OR instr(',' || jd.eligible_departments || ',', ',' || s.department || ',') > 0)
       ${joinClauses(eligConditions)}
       GROUP BY s.department`
    )
    .all({ ...studentParams, ...driveParams }) as { department: string; eligible_students: number }[];

  // Placed per department (respecting company/role/status/date filters)
  const placedConditions = [...studentWhere, ...driveWhere, ...appWhere, "a.status = 'Selected'"];
  const placedRows = db
    .prepare(
      `SELECT
         s.department,
         COUNT(DISTINCT a.student_id) AS placed_students,
         ROUND(AVG(o.salary_lpa), 2) AS avg_salary_lpa
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       LEFT JOIN offers o ON o.application_id = a.id
       ${joinClauses(placedConditions)}
       GROUP BY s.department`
    )
    .all({ ...studentParams, ...driveParams, ...appParams }) as {
      department: string;
      placed_students: number;
      avg_salary_lpa: number | null;
    }[];

  const orderedDepts = ['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil'];
  const cohortMap = new Map(cohortRows.map((r) => [r.department, r]));
  const eligMap = new Map(eligRows.map((r) => [r.department, r.eligible_students]));
  const placedMap = new Map(placedRows.map((r) => [r.department, r]));

  return orderedDepts
    .filter((d) => !filters.department || filters.department === 'ALL' || filters.department === d)
    .map((dept) => {
      const cohort = cohortMap.get(dept);
      const totalStudents = cohort?.total_students ?? 0;
      const eligibleStudents = eligMap.get(dept) ?? 0;
      const placedInfo = placedMap.get(dept);
      const placedStudents = placedInfo?.placed_students ?? 0;
      const placementPercentage =
        eligibleStudents > 0
          ? Number(((placedStudents * 100.0) / eligibleStudents).toFixed(1))
          : 0;
      const cohortPlacementPct =
        totalStudents > 0
          ? Number(((placedStudents * 100.0) / totalStudents).toFixed(1))
          : 0;

      return {
        department: dept,
        totalStudents,
        eligibleStudents,
        placedStudents,
        avgCgpa: cohort?.avg_cgpa ?? 0,
        avgSalaryLpa: placedInfo?.avg_salary_lpa ?? 0,
        placementPercentage,
        cohortPlacementPct,
      };
    });
}

export function getApplicationStatus(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);
  const allConditions = [...studentWhere, ...driveWhere, ...appWhere];
  const params = { ...studentParams, ...driveParams, ...appParams };

  const rows = db
    .prepare(
      `SELECT
         a.status,
         COUNT(a.id) AS count
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       ${joinClauses(allConditions)}
       GROUP BY a.status`
    )
    .all(params) as { status: string; count: number }[];

  const statusOrder = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn'];
  const map = new Map(rows.map((r) => [r.status, r.count]));
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return statusOrder.map((status) => {
    const count = map.get(status) ?? 0;
    return {
      status,
      count,
      percentage: total > 0 ? Number(((count * 100.0) / total).toFixed(1)) : 0,
    };
  });
}

export function getCompanyPerformance(
  filters: AnalyticsFilters,
  options: { search?: string; sortBy?: string; sortDir?: 'asc' | 'desc'; page?: number; pageSize?: number } = {}
) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);
  const conditions = [...studentWhere, ...driveWhere, ...appWhere];
  const params: Record<string, string | number> = { ...studentParams, ...driveParams, ...appParams };

  if (options.search && options.search.trim()) {
    conditions.push('(c.name LIKE @search OR c.industry LIKE @search OR jd.job_role LIKE @search)');
    params.search = `%${options.search.trim()}%`;
  }

  const sortMap: Record<string, string> = {
    companyName: 'c.name',
    totalApplications: 'total_applications',
    shortlisted: 'shortlisted_candidates',
    selected: 'selected_candidates',
    selectionPercentage: 'selection_percentage',
    avgPackageLpa: 'avg_package_lpa',
  };
  const sortCol = sortMap[options.sortBy || 'totalApplications'] || 'total_applications';
  const sortDir = options.sortDir === 'asc' ? 'ASC' : 'DESC';

  const allRows = db
    .prepare(
      `SELECT
         c.id AS company_id,
         c.name AS company_name,
         c.industry,
         c.tier,
         GROUP_CONCAT(DISTINCT jd.job_role) AS job_roles,
         COUNT(a.id) AS total_applications,
         COUNT(CASE WHEN a.status IN ('Shortlisted', 'Interview', 'Selected') THEN 1 END) AS shortlisted_candidates,
         COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS selected_candidates,
         ROUND(
           (COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) * 100.0) /
           NULLIF(COUNT(a.id), 0),
           2
         ) AS selection_percentage,
         ROUND(AVG(jd.salary_lpa), 2) AS avg_package_lpa,
         MAX(jd.salary_lpa) AS max_package_lpa
       FROM companies c
       JOIN job_drives jd ON jd.company_id = c.id
       LEFT JOIN applications a ON a.job_drive_id = jd.id
       LEFT JOIN students s ON a.student_id = s.id
       ${joinClauses(conditions)}
       GROUP BY c.id, c.name, c.industry, c.tier
       HAVING COUNT(jd.id) > 0
       ORDER BY ${sortCol} ${sortDir}, c.name ASC`
    )
    .all(params) as {
      company_id: number;
      company_name: string;
      industry: string;
      tier: string;
      job_roles: string;
      total_applications: number;
      shortlisted_candidates: number;
      selected_candidates: number;
      selection_percentage: number | null;
      avg_package_lpa: number;
      max_package_lpa: number;
    }[];

  const page = Math.max(1, options.page || 1);
  const pageSize = Math.max(1, Math.min(50, options.pageSize || 8));
  const totalCount = allRows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const offset = (page - 1) * pageSize;

  const formatRow = (r: (typeof allRows)[number]) => ({
    companyId: r.company_id,
    companyName: r.company_name,
    industry: r.industry,
    tier: r.tier,
    jobRoles: r.job_roles ? r.job_roles.split(',').slice(0, 2).join(', ') : '',
    totalApplications: r.total_applications,
    shortlistedCandidates: r.shortlisted_candidates,
    selectedCandidates: r.selected_candidates,
    selectionPercentage: r.selection_percentage ?? 0,
    avgPackageLpa: r.avg_package_lpa ?? 0,
    maxPackageLpa: r.max_package_lpa ?? 0,
  });

  return {
    chartData: allRows.slice(0, 10).map(formatRow),
    items: allRows.slice(offset, offset + pageSize).map(formatRow),
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages,
    },
  };
}

export function getSalaryStatistics(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, appWhere, studentParams, driveParams, appParams } =
    buildFilterClauses(filters);
  const baseConditions = [...studentWhere, ...driveWhere, ...appWhere];
  const params = { ...studentParams, ...driveParams, ...appParams };

  const summary = db
    .prepare(
      `SELECT
         ROUND(AVG(o.salary_lpa), 2) AS avg_package_lpa,
         MAX(o.salary_lpa) AS highest_package_lpa,
         MIN(o.salary_lpa) AS lowest_package_lpa,
         COUNT(o.id) AS total_offers
       FROM offers o
       JOIN applications a ON o.application_id = a.id
       JOIN students s ON o.student_id = s.id
       JOIN job_drives jd ON o.job_drive_id = jd.id
       ${joinClauses(baseConditions)}`
    )
    .get(params) as {
      avg_package_lpa: number | null;
      highest_package_lpa: number | null;
      lowest_package_lpa: number | null;
      total_offers: number;
    };

  const companyWise = db
    .prepare(
      `SELECT
         c.id AS company_id,
         c.name AS company_name,
         ROUND(AVG(jd.salary_lpa), 2) AS avg_package_lpa,
         MAX(jd.salary_lpa) AS highest_package_lpa,
         COUNT(DISTINCT o.id) AS offers_count
       FROM companies c
       JOIN job_drives jd ON jd.company_id = c.id
       LEFT JOIN applications a ON a.job_drive_id = jd.id
       LEFT JOIN students s ON a.student_id = s.id
       LEFT JOIN offers o ON o.application_id = a.id
       ${joinClauses([...studentWhere, ...driveWhere, ...appWhere])}
       GROUP BY c.id, c.name
       HAVING COUNT(jd.id) > 0
       ORDER BY highest_package_lpa DESC
       LIMIT 10`
    )
    .all(params) as {
      company_id: number;
      company_name: string;
      avg_package_lpa: number;
      highest_package_lpa: number;
      offers_count: number;
    }[];

  return {
    averagePackageLpa: summary.avg_package_lpa ?? 0,
    highestPackageLpa: summary.highest_package_lpa ?? 0,
    lowestPackageLpa: summary.lowest_package_lpa ?? 0,
    totalOffers: summary.total_offers,
    companies: companyWise.map((c) => ({
      companyId: c.company_id,
      companyName: c.company_name,
      avgPackageLpa: c.avg_package_lpa,
      highestPackageLpa: c.highest_package_lpa,
      offersCount: c.offers_count,
    })),
  };
}

export function getEligibleStudents(
  filters: AnalyticsFilters,
  options: { search?: string; sortBy?: string; sortDir?: 'asc' | 'desc'; page?: number; pageSize?: number } = {}
) {
  const { studentWhere, driveWhere, studentParams, driveParams } = buildFilterClauses(filters);
  const conditions = [
    ...studentWhere,
    ...driveWhere,
    "jd.drive_status IN ('ACTIVE', 'COMPLETED')",
  ];
  const params: Record<string, string | number> = { ...studentParams, ...driveParams };

  if (options.search && options.search.trim()) {
    conditions.push('(s.full_name LIKE @search OR s.roll_number LIKE @search OR s.department LIKE @search)');
    params.search = `%${options.search.trim()}%`;
  }

  const sortMap: Record<string, string> = {
    fullName: 's.full_name',
    cgpa: 's.cgpa',
    department: 's.department',
    eligibleDrivesCount: 'eligible_drives_count',
    placementStatus: 's.placement_status',
  };
  const sortCol = sortMap[options.sortBy || 'cgpa'] || 's.cgpa';
  const sortDir = options.sortDir === 'asc' ? 'ASC' : 'DESC';

  const rows = db
    .prepare(
      `SELECT
         s.id,
         s.roll_number,
         s.full_name,
         s.email,
         s.department,
         s.graduation_year,
         s.academic_year,
         s.cgpa,
         s.active_backlogs,
         s.placement_status,
         COUNT(DISTINCT jd.id) AS eligible_drives_count,
         COUNT(DISTINCT a.id) AS applications_count,
         COUNT(DISTINCT o.id) AS offers_count
       FROM students s
       JOIN job_drives jd
         ON s.graduation_year = jd.graduation_year
        AND s.cgpa >= jd.min_cgpa
        AND s.active_backlogs <= jd.max_backlogs
        AND (jd.eligible_departments = 'ALL' OR instr(',' || jd.eligible_departments || ',', ',' || s.department || ',') > 0)
       LEFT JOIN applications a ON a.student_id = s.id AND a.job_drive_id = jd.id
       LEFT JOIN offers o ON o.student_id = s.id
       ${joinClauses(conditions)}
       GROUP BY s.id
       ORDER BY ${sortCol} ${sortDir}, s.full_name ASC`
    )
    .all(params) as {
      id: number;
      roll_number: string;
      full_name: string;
      email: string;
      department: string;
      graduation_year: number;
      academic_year: string;
      cgpa: number;
      active_backlogs: number;
      placement_status: string;
      eligible_drives_count: number;
      applications_count: number;
      offers_count: number;
    }[];

  const page = Math.max(1, options.page || 1);
  const pageSize = Math.max(1, Math.min(50, options.pageSize || 10));
  const totalCount = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const offset = (page - 1) * pageSize;

  return {
    items: rows.slice(offset, offset + pageSize).map((r) => ({
      id: r.id,
      rollNumber: r.roll_number,
      fullName: r.full_name,
      email: r.email,
      department: r.department,
      graduationYear: r.graduation_year,
      academicYear: r.academic_year,
      cgpa: r.cgpa,
      activeBacklogs: r.active_backlogs,
      placementStatus: r.placement_status,
      eligibleDrivesCount: r.eligible_drives_count,
      applicationsCount: r.applications_count,
      offersCount: r.offers_count,
    })),
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages,
    },
  };
}

export function getRecentActivity(filters: AnalyticsFilters) {
  const { studentWhere, driveWhere, studentParams, driveParams } = buildFilterClauses(filters);
  const conditions = [...studentWhere, ...driveWhere];
  const params = { ...studentParams, ...driveParams };

  const rows = db
    .prepare(
      `SELECT
         a.id AS application_id,
         s.full_name AS student_name,
         s.roll_number,
         s.department,
         c.name AS company_name,
         jd.job_role,
         jd.salary_lpa,
         a.status,
         a.updated_at
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       JOIN companies c ON jd.company_id = c.id
       ${joinClauses(conditions)}
       ORDER BY a.updated_at DESC, a.id DESC
       LIMIT 12`
    )
    .all(params) as {
      application_id: number;
      student_name: string;
      roll_number: string;
      department: string;
      company_name: string;
      job_role: string;
      salary_lpa: number;
      status: string;
      updated_at: string;
    }[];

  return rows.map((r) => ({
    id: r.application_id,
    studentName: r.student_name,
    rollNumber: r.roll_number,
    department: r.department,
    companyName: r.company_name,
    jobRole: r.job_role,
    salaryLpa: r.salary_lpa,
    status: r.status,
    updatedAt: r.updated_at,
  }));
}

export function exportPlacementCsv(filters: AnalyticsFilters): string {
  const companyPerf = getCompanyPerformance(filters, { page: 1, pageSize: 50 });
  const deptWise = getDepartmentWise(filters);

  const lines: string[] = [];
  lines.push('SECTION: COMPANY RECRUITMENT PERFORMANCE');
  lines.push('Company,Industry,Tier,Roles,Total Applications,Shortlisted,Selected Candidates,Selection %,Avg Package (LPA),Max Package (LPA)');
  for (const row of companyPerf.items) {
    lines.push(
      [
        `"${row.companyName}"`,
        `"${row.industry}"`,
        row.tier,
        `"${row.jobRoles}"`,
        row.totalApplications,
        row.shortlistedCandidates,
        row.selectedCandidates,
        row.selectionPercentage,
        row.avgPackageLpa,
        row.maxPackageLpa,
      ].join(',')
    );
  }

  lines.push('');
  lines.push('SECTION: DEPARTMENT-WISE PLACEMENT SUMMARY');
  lines.push('Department,Total Students,Eligible Students,Placed Students,Avg CGPA,Avg Package (LPA),Placement % (Eligible)');
  for (const d of deptWise) {
    lines.push(
      [
        `"${d.department}"`,
        d.totalStudents,
        d.eligibleStudents,
        d.placedStudents,
        d.avgCgpa,
        d.avgSalaryLpa,
        d.placementPercentage,
      ].join(',')
    );
  }

  return lines.join('\n');
}
