import crypto from 'crypto';
import { db } from './database';

export function listStudents(params: {
  search?: string;
  department?: string;
  academicYear?: string;
  graduationYear?: number;
  page?: number;
  pageSize?: number;
}) {
  const where: string[] = [];
  const sqlParams: Record<string, string | number> = {};

  if (params.academicYear && params.academicYear !== 'ALL') {
    where.push('s.academic_year = @academicYear');
    sqlParams.academicYear = params.academicYear;
  }
  if (params.graduationYear) {
    where.push('s.graduation_year = @graduationYear');
    sqlParams.graduationYear = params.graduationYear;
  }
  if (params.department && params.department !== 'ALL') {
    where.push('s.department = @department');
    sqlParams.department = params.department;
  }
  if (params.search && params.search.trim()) {
    where.push('(s.full_name LIKE @search OR s.roll_number LIKE @search OR s.email LIKE @search)');
    sqlParams.search = `%${params.search.trim()}%`;
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const all = db
    .prepare(
      `SELECT
         s.*,
         COUNT(DISTINCT a.id) AS applications_count,
         COUNT(DISTINCT o.id) AS offers_count,
         MAX(o.salary_lpa) AS highest_offer_lpa,
         GROUP_CONCAT(DISTINCT sk.name) AS skills
       FROM students s
       LEFT JOIN applications a ON a.student_id = s.id
       LEFT JOIN offers o ON o.student_id = s.id
       LEFT JOIN student_skills ss ON ss.student_id = s.id
       LEFT JOIN skills sk ON sk.id = ss.skill_id
       ${whereClause}
       GROUP BY s.id
       ORDER BY s.cgpa DESC, s.full_name ASC`
    )
    .all(sqlParams) as any[];

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize || 12));
  const totalCount = all.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const offset = (page - 1) * pageSize;

  return {
    items: all.slice(offset, offset + pageSize).map((r) => ({
      id: r.id,
      rollNumber: r.roll_number,
      fullName: r.full_name,
      email: r.email,
      department: r.department,
      graduationYear: r.graduation_year,
      academicYear: r.academic_year,
      cgpa: r.cgpa,
      activeBacklogs: r.active_backlogs,
      phone: r.phone,
      placementStatus: r.placement_status,
      applicationsCount: r.applications_count,
      offersCount: r.offers_count,
      highestOfferLpa: r.highest_offer_lpa ?? null,
      skills: r.skills ? String(r.skills).split(',') : [],
    })),
    pagination: { page, pageSize, totalCount, totalPages },
  };
}

export function createStudent(input: {
  rollNumber: string;
  fullName: string;
  email: string;
  department: string;
  graduationYear: number;
  academicYear: string;
  cgpa: number;
  activeBacklogs: number;
  phone: string;
}) {
  const tx = db.transaction(() => {
    const hash = crypto.createHash('sha256').update('Student@2026').digest('hex');
    const uRes = db
      .prepare('INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
      .run(input.email, hash, input.fullName, 'STUDENT');

    const sRes = db
      .prepare(
        `INSERT INTO students (
          user_id, roll_number, full_name, email, department,
          graduation_year, academic_year, cgpa, active_backlogs, phone, placement_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPLACED')`
      )
      .run(
        Number(uRes.lastInsertRowid),
        input.rollNumber,
        input.fullName,
        input.email,
        input.department,
        input.graduationYear,
        input.academicYear,
        input.cgpa,
        input.activeBacklogs,
        input.phone
      );

    return Number(sRes.lastInsertRowid);
  });

  const id = tx();
  return db.prepare('SELECT * FROM students WHERE id = ?').get(id);
}

export function listCompanies() {
  return db
    .prepare(
      `SELECT
         c.*,
         COUNT(DISTINCT jd.id) AS total_drives,
         COUNT(DISTINCT CASE WHEN jd.drive_status = 'ACTIVE' THEN jd.id END) AS active_drives,
         COUNT(DISTINCT a.id) AS total_applications,
         COUNT(DISTINCT o.student_id) AS hired_students,
         MAX(jd.salary_lpa) AS max_package_lpa,
         MAX(r.full_name) AS recruiter_name,
         MAX(r.email) AS recruiter_email
       FROM companies c
       LEFT JOIN recruiters r ON r.company_id = c.id
       LEFT JOIN job_drives jd ON jd.company_id = c.id
       LEFT JOIN applications a ON a.job_drive_id = jd.id
       LEFT JOIN offers o ON o.company_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    )
    .all()
    .map((r: any) => ({
      id: r.id,
      name: r.name,
      industry: r.industry,
      tier: r.tier,
      website: r.website,
      headquarters: r.headquarters,
      totalDrives: r.total_drives,
      activeDrives: r.active_drives,
      totalApplications: r.total_applications,
      hiredStudents: r.hired_students,
      maxPackageLpa: r.max_package_lpa ?? 0,
      recruiterName: r.recruiter_name ?? 'Assigned Partner',
      recruiterEmail: r.recruiter_email ?? '',
    }));
}

export function createCompany(input: {
  name: string;
  industry: string;
  tier: string;
  website: string;
  headquarters: string;
  recruiterName: string;
  recruiterEmail: string;
}) {
  const tx = db.transaction(() => {
    const cRes = db
      .prepare('INSERT INTO companies (name, industry, tier, website, headquarters) VALUES (?, ?, ?, ?, ?)')
      .run(input.name, input.industry, input.tier, input.website, input.headquarters);
    const companyId = Number(cRes.lastInsertRowid);

    const hash = crypto.createHash('sha256').update('Recruiter@2026').digest('hex');
    const uRes = db
      .prepare('INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
      .run(input.recruiterEmail, hash, input.recruiterName, 'RECRUITER');

    db.prepare(
      'INSERT INTO recruiters (user_id, company_id, full_name, email, phone, designation) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      Number(uRes.lastInsertRowid),
      companyId,
      input.recruiterName,
      input.recruiterEmail,
      '+91-9845000000',
      'Campus Lead'
    );

    return companyId;
  });

  const id = tx();
  return db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
}

export function listJobDrives(filters: { academicYear?: string; status?: string }) {
  const where: string[] = [];
  const params: Record<string, string> = {};

  if (filters.academicYear && filters.academicYear !== 'ALL') {
    where.push('jd.academic_year = @academicYear');
    params.academicYear = filters.academicYear;
  }
  if (filters.status && filters.status !== 'ALL') {
    where.push('jd.drive_status = @status');
    params.status = filters.status;
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  return db
    .prepare(
      `SELECT
         jd.*,
         c.name AS company_name,
         c.industry,
         c.tier,
         COUNT(DISTINCT a.id) AS applicants_count,
         COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS selected_count
       FROM job_drives jd
       JOIN companies c ON jd.company_id = c.id
       LEFT JOIN applications a ON a.job_drive_id = jd.id
       ${whereClause}
       GROUP BY jd.id
       ORDER BY jd.drive_date DESC, jd.id DESC`
    )
    .all(params)
    .map((r: any) => ({
      id: r.id,
      companyId: r.company_id,
      companyName: r.company_name,
      industry: r.industry,
      tier: r.tier,
      jobRole: r.job_role,
      academicYear: r.academic_year,
      graduationYear: r.graduation_year,
      minCgpa: r.min_cgpa,
      maxBacklogs: r.max_backlogs,
      eligibleDepartments: r.eligible_departments,
      salaryLpa: r.salary_lpa,
      driveDate: r.drive_date,
      driveStatus: r.drive_status,
      openPositions: r.open_positions,
      applicantsCount: r.applicants_count,
      selectedCount: r.selected_count,
    }));
}

export function createJobDrive(input: {
  companyId: number;
  jobRole: string;
  academicYear: string;
  graduationYear: number;
  minCgpa: number;
  maxBacklogs: number;
  eligibleDepartments: string;
  salaryLpa: number;
  driveDate: string;
  openPositions: number;
}) {
  const tx = db.transaction(() => {
    const rec = db
      .prepare('SELECT id FROM recruiters WHERE company_id = ? LIMIT 1')
      .get(input.companyId) as { id: number } | undefined;

    if (!rec) {
      throw new Error('No recruiter registered for selected company');
    }

    const dRes = db
      .prepare(
        `INSERT INTO job_drives (
          company_id, recruiter_id, job_role, academic_year, graduation_year,
          min_cgpa, max_backlogs, eligible_departments, salary_lpa, drive_date, drive_status, open_positions
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`
      )
      .run(
        input.companyId,
        rec.id,
        input.jobRole,
        input.academicYear,
        input.graduationYear,
        input.minCgpa,
        input.maxBacklogs,
        input.eligibleDepartments,
        input.salaryLpa,
        input.driveDate,
        input.openPositions
      );

    const driveId = Number(dRes.lastInsertRowid);
    const insertRound = db.prepare(
      'INSERT INTO interview_rounds (job_drive_id, round_number, round_name, round_type, scheduled_at) VALUES (?, ?, ?, ?, ?)'
    );
    insertRound.run(driveId, 1, 'Online Coding & Aptitude', 'APTITUDE', `${input.driveDate} 09:30:00`);
    insertRound.run(driveId, 2, 'Technical Interview', 'TECHNICAL', `${input.driveDate} 14:00:00`);
    insertRound.run(driveId, 3, 'HR & Culture Round', 'HR', `${input.driveDate} 16:30:00`);

    return driveId;
  });

  const driveId = tx();
  return db.prepare('SELECT * FROM job_drives WHERE id = ?').get(driveId);
}

export function listApplications(params: {
  academicYear?: string;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const where: string[] = [];
  const sqlParams: Record<string, string> = {};

  if (params.academicYear && params.academicYear !== 'ALL') {
    where.push('jd.academic_year = @academicYear');
    sqlParams.academicYear = params.academicYear;
  }
  if (params.status && params.status !== 'ALL') {
    where.push('a.status = @status');
    sqlParams.status = params.status;
  }
  if (params.search && params.search.trim()) {
    where.push('(s.full_name LIKE @search OR s.roll_number LIKE @search OR c.name LIKE @search OR jd.job_role LIKE @search)');
    sqlParams.search = `%${params.search.trim()}%`;
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT
         a.id,
         a.student_id,
         a.job_drive_id,
         a.status,
         a.applied_at,
         a.updated_at,
         s.roll_number,
         s.full_name AS student_name,
         s.department,
         s.cgpa,
         c.name AS company_name,
         jd.job_role,
         jd.salary_lpa,
         jd.academic_year
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       JOIN companies c ON jd.company_id = c.id
       ${whereClause}
       ORDER BY a.updated_at DESC, a.id DESC`
    )
    .all(sqlParams) as any[];

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize || 12));
  const totalCount = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const offset = (page - 1) * pageSize;

  return {
    items: rows.slice(offset, offset + pageSize).map((r) => ({
      id: r.id,
      studentId: r.student_id,
      jobDriveId: r.job_drive_id,
      status: r.status,
      appliedAt: r.applied_at,
      updatedAt: r.updated_at,
      rollNumber: r.roll_number,
      studentName: r.student_name,
      department: r.department,
      cgpa: r.cgpa,
      companyName: r.company_name,
      jobRole: r.job_role,
      salaryLpa: r.salary_lpa,
      academicYear: r.academic_year,
    })),
    pagination: { page, pageSize, totalCount, totalPages },
  };
}

export function createApplication(studentId: number, jobDriveId: number) {
  const tx = db.transaction(() => {
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
    const drive = db.prepare('SELECT * FROM job_drives WHERE id = ?').get(jobDriveId) as any;
    if (!student || !drive) {
      throw new Error('Student or Job Drive not found');
    }
    if (student.cgpa < drive.min_cgpa || student.active_backlogs > drive.max_backlogs) {
      throw new Error('Student does not meet minimum CGPA or backlog eligibility criteria');
    }

    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const res = db
      .prepare('INSERT INTO applications (student_id, job_drive_id, status, applied_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(studentId, jobDriveId, 'Applied', now, now);

    return Number(res.lastInsertRowid);
  });

  const appId = tx();
  return db.prepare('SELECT * FROM applications WHERE id = ?').get(appId);
}

export function updateApplicationStatus(
  applicationId: number,
  newStatus: 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected' | 'Withdrawn'
) {
  const tx = db.transaction(() => {
    const app = db
      .prepare(
        `SELECT a.*, jd.company_id, jd.salary_lpa
         FROM applications a
         JOIN job_drives jd ON a.job_drive_id = jd.id
         WHERE a.id = ?`
      )
      .get(applicationId) as any;

    if (!app) {
      throw new Error('Application not found');
    }

    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(
      newStatus,
      now,
      applicationId
    );

    if (newStatus === 'Selected') {
      const existingOffer = db
        .prepare('SELECT id FROM offers WHERE application_id = ?')
        .get(applicationId);
      if (!existingOffer) {
        db.prepare(
          `INSERT INTO offers (application_id, student_id, job_drive_id, company_id, salary_lpa, offer_status, offered_at, accepted_at)
           VALUES (?, ?, ?, ?, ?, 'ACCEPTED', ?, ?)`
        ).run(applicationId, app.student_id, app.job_drive_id, app.company_id, app.salary_lpa, now, now);
      }
      db.prepare("UPDATE students SET placement_status = 'PLACED' WHERE id = ?").run(app.student_id);
    } else {
      // Remove offer if status moved away from Selected and recalculate student placement_status
      db.prepare('DELETE FROM offers WHERE application_id = ?').run(applicationId);
      const remainingOffers = db
        .prepare('SELECT COUNT(*) AS cnt FROM offers WHERE student_id = ?')
        .get(app.student_id) as { cnt: number };
      db.prepare('UPDATE students SET placement_status = ? WHERE id = ?').run(
        remainingOffers.cnt > 0 ? 'PLACED' : 'UNPLACED',
        app.student_id
      );
    }

    return db
      .prepare(
        `SELECT a.*, s.full_name AS student_name, c.name AS company_name, jd.job_role
         FROM applications a
         JOIN students s ON a.student_id = s.id
         JOIN job_drives jd ON a.job_drive_id = jd.id
         JOIN companies c ON jd.company_id = c.id
         WHERE a.id = ?`
      )
      .get(applicationId);
  });

  return tx();
}

export function listInterviews(params: { academicYear?: string }) {
  const where = params.academicYear && params.academicYear !== 'ALL' ? 'WHERE jd.academic_year = @academicYear' : '';
  return db
    .prepare(
      `SELECT
         a.id AS application_id,
         a.status AS application_status,
         s.id AS student_id,
         s.full_name AS student_name,
         s.roll_number,
         s.department,
         s.cgpa,
         c.name AS company_name,
         jd.id AS job_drive_id,
         jd.job_role,
         jd.salary_lpa,
         ir.id AS round_id,
         ir.round_number,
         ir.round_name,
         ir.round_type,
         ir.scheduled_at,
         res.result_status,
         res.score,
         res.interviewer_notes
       FROM applications a
       JOIN students s ON a.student_id = s.id
       JOIN job_drives jd ON a.job_drive_id = jd.id
       JOIN companies c ON jd.company_id = c.id
       JOIN interview_rounds ir ON ir.job_drive_id = jd.id
       LEFT JOIN interview_results res ON res.application_id = a.id AND res.round_id = ir.id
       ${where}
       ORDER BY a.updated_at DESC, ir.round_number ASC
       LIMIT 120`
    )
    .all(params.academicYear && params.academicYear !== 'ALL' ? { academicYear: params.academicYear } : {})
    .map((r: any) => ({
      applicationId: r.application_id,
      applicationStatus: r.application_status,
      studentId: r.student_id,
      studentName: r.student_name,
      rollNumber: r.roll_number,
      department: r.department,
      cgpa: r.cgpa,
      companyName: r.company_name,
      jobDriveId: r.job_drive_id,
      jobRole: r.job_role,
      salaryLpa: r.salary_lpa,
      roundId: r.round_id,
      roundNumber: r.round_number,
      roundName: r.round_name,
      roundType: r.round_type,
      scheduledAt: r.scheduled_at,
      resultStatus: r.result_status ?? 'PENDING',
      score: r.score,
      interviewerNotes: r.interviewer_notes ?? '',
    }));
}

export function evaluateInterview(input: {
  applicationId: number;
  roundId: number;
  resultStatus: 'PENDING' | 'PASSED' | 'FAILED' | 'NO_SHOW';
  score: number | null;
  notes: string;
}) {
  const tx = db.transaction(() => {
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    db.prepare(
      `INSERT INTO interview_results (application_id, round_id, result_status, score, interviewer_notes, evaluated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(application_id, round_id) DO UPDATE SET
         result_status = excluded.result_status,
         score = excluded.score,
         interviewer_notes = excluded.interviewer_notes,
         evaluated_at = excluded.evaluated_at`
    ).run(input.applicationId, input.roundId, input.resultStatus, input.score, input.notes, now);

    const round = db.prepare('SELECT round_number, job_drive_id FROM interview_rounds WHERE id = ?').get(input.roundId) as any;
    const totalRounds = db
      .prepare('SELECT COUNT(*) AS cnt FROM interview_rounds WHERE job_drive_id = ?')
      .get(round.job_drive_id) as { cnt: number };

    if (input.resultStatus === 'FAILED' || input.resultStatus === 'NO_SHOW') {
      updateApplicationStatus(input.applicationId, 'Rejected');
    } else if (input.resultStatus === 'PASSED') {
      if (round.round_number >= totalRounds.cnt) {
        updateApplicationStatus(input.applicationId, 'Selected');
      } else {
        updateApplicationStatus(input.applicationId, 'Interview');
      }
    }

    return { ok: true };
  });

  return tx();
}
