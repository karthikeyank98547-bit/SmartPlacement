import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'smartplacement.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function initializeDatabase(): void {
  db.exec(`
    -- 1. Users table (Authentication & RBAC)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER', 'STUDENT')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 2. Students table
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      roll_number TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL CHECK (department IN ('CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil')),
      graduation_year INTEGER NOT NULL,
      academic_year TEXT NOT NULL,
      cgpa REAL NOT NULL CHECK (cgpa >= 0 AND cgpa <= 10),
      active_backlogs INTEGER NOT NULL DEFAULT 0 CHECK (active_backlogs >= 0),
      phone TEXT NOT NULL,
      placement_status TEXT NOT NULL DEFAULT 'UNPLACED' CHECK (placement_status IN ('UNPLACED', 'PLACED', 'OPTED_OUT')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 3. Companies table
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      industry TEXT NOT NULL,
      tier TEXT NOT NULL CHECK (tier IN ('TIER_1', 'TIER_2', 'CORE', 'DREAM')),
      website TEXT NOT NULL,
      headquarters TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4. Recruiters table
    CREATE TABLE IF NOT EXISTS recruiters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      company_id INTEGER NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      designation TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    -- 5. Job Drives table
    CREATE TABLE IF NOT EXISTS job_drives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      recruiter_id INTEGER NOT NULL,
      job_role TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      graduation_year INTEGER NOT NULL,
      min_cgpa REAL NOT NULL CHECK (min_cgpa >= 0 AND min_cgpa <= 10),
      max_backlogs INTEGER NOT NULL DEFAULT 0 CHECK (max_backlogs >= 0),
      eligible_departments TEXT NOT NULL,
      salary_lpa REAL NOT NULL CHECK (salary_lpa > 0),
      drive_date TEXT NOT NULL,
      drive_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (drive_status IN ('UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
      open_positions INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
      FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE
    );

    -- 6. Applications table
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      job_drive_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn')),
      applied_at TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (student_id, job_drive_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE
    );

    -- 7. Interview Rounds table
    CREATE TABLE IF NOT EXISTS interview_rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_drive_id INTEGER NOT NULL,
      round_number INTEGER NOT NULL,
      round_name TEXT NOT NULL,
      round_type TEXT NOT NULL CHECK (round_type IN ('APTITUDE', 'TECHNICAL', 'SYSTEM_DESIGN', 'HR')),
      scheduled_at TEXT NOT NULL,
      UNIQUE (job_drive_id, round_number),
      FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE
    );

    -- 8. Interview Results table
    CREATE TABLE IF NOT EXISTS interview_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_id INTEGER NOT NULL,
      round_id INTEGER NOT NULL,
      result_status TEXT NOT NULL CHECK (result_status IN ('PENDING', 'PASSED', 'FAILED', 'NO_SHOW')),
      score REAL CHECK (score >= 0 AND score <= 100),
      interviewer_notes TEXT,
      evaluated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (application_id, round_id),
      FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      FOREIGN KEY (round_id) REFERENCES interview_rounds(id) ON DELETE CASCADE
    );

    -- 9. Offers table
    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_id INTEGER NOT NULL UNIQUE,
      student_id INTEGER NOT NULL,
      job_drive_id INTEGER NOT NULL,
      company_id INTEGER NOT NULL,
      salary_lpa REAL NOT NULL CHECK (salary_lpa > 0),
      offer_status TEXT NOT NULL DEFAULT 'ISSUED' CHECK (offer_status IN ('ISSUED', 'ACCEPTED', 'DECLINED')),
      offered_at TEXT NOT NULL DEFAULT (datetime('now')),
      accepted_at TEXT,
      FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE,
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    -- 10. Skills table
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL
    );

    -- 11. Student Skills junction table
    CREATE TABLE IF NOT EXISTS student_skills (
      student_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      proficiency_level TEXT NOT NULL CHECK (proficiency_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
      PRIMARY KEY (student_id, skill_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    -- 12. Job Skills junction table
    CREATE TABLE IF NOT EXISTS job_skills (
      job_drive_id INTEGER NOT NULL,
      skill_id INTEGER NOT NULL,
      is_mandatory INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (job_drive_id, skill_id),
      FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
    );

    -- Indexes for high-performance analytics queries
    CREATE INDEX IF NOT EXISTS idx_students_cohort ON students(academic_year, graduation_year, department);
    CREATE INDEX IF NOT EXISTS idx_students_eligibility ON students(cgpa, active_backlogs, graduation_year);
    CREATE INDEX IF NOT EXISTS idx_drives_filters ON job_drives(academic_year, graduation_year, drive_status, company_id);
    CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status, applied_at);
    CREATE INDEX IF NOT EXISTS idx_applications_drive ON applications(job_drive_id, student_id);
    CREATE INDEX IF NOT EXISTS idx_offers_student ON offers(student_id, offer_status);
    CREATE INDEX IF NOT EXISTS idx_offers_company ON offers(company_id, salary_lpa);

    -- SQL Views for normalized reporting
    DROP VIEW IF EXISTS v_student_eligibility;
    CREATE VIEW v_student_eligibility AS
    SELECT
      s.id AS student_id,
      s.roll_number,
      s.full_name,
      s.department,
      s.graduation_year,
      s.academic_year,
      s.cgpa,
      s.active_backlogs,
      s.placement_status,
      jd.id AS job_drive_id,
      jd.job_role,
      jd.company_id,
      jd.drive_status,
      jd.salary_lpa
    FROM students s
    JOIN job_drives jd
      ON s.graduation_year = jd.graduation_year
     AND s.cgpa >= jd.min_cgpa
     AND s.active_backlogs <= jd.max_backlogs
     AND (jd.eligible_departments = 'ALL' OR instr(',' || jd.eligible_departments || ',', ',' || s.department || ',') > 0)
     AND jd.drive_status IN ('ACTIVE', 'COMPLETED');

    DROP VIEW IF EXISTS v_company_recruitment_summary;
    CREATE VIEW v_company_recruitment_summary AS
    SELECT
      c.id AS company_id,
      c.name AS company_name,
      c.industry,
      c.tier,
      jd.academic_year,
      jd.graduation_year,
      COUNT(a.id) AS total_applications,
      COUNT(CASE WHEN a.status IN ('Shortlisted', 'Interview', 'Selected') THEN 1 END) AS shortlisted_count,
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
    GROUP BY c.id, c.name, c.industry, c.tier, jd.academic_year, jd.graduation_year;
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (userCount.cnt === 0) {
    seedDatabase();
  }
}

function seedDatabase(): void {
  const seedTx = db.transaction(() => {
    const insertUser = db.prepare(
      'INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
    );

    // Core administrative & placement officer accounts
    insertUser.run('director@smartplacement.edu', hashPassword('Admin@2026'), 'Dr. Claire Vance', 'ADMIN');
    insertUser.run('tpo@smartplacement.edu', hashPassword('Officer@2026'), 'Arjun Mehta', 'PLACEMENT_OFFICER');

    // Skills catalog
    const skillsList = [
      ['Java & Spring Boot', 'Backend'],
      ['React & TypeScript', 'Frontend'],
      ['MySQL & PostgreSQL', 'Database'],
      ['Python & ML', 'Data Science'],
      ['Embedded C / VLSI', 'Core Electronics'],
      ['System Design', 'Architecture'],
      ['CAD / SolidWorks', 'Mechanical'],
      ['AutoCAD / STAAD Pro', 'Civil'],
      ['Cloud & Docker', 'DevOps'],
      ['Data Structures', 'Core CS'],
    ];
    const insertSkill = db.prepare('INSERT INTO skills (name, category) VALUES (?, ?)');
    for (const [name, category] of skillsList) {
      insertSkill.run(name, category);
    }

    // Companies
    const companiesData = [
      ['Atlassian', 'Enterprise SaaS', 'DREAM', 'https://atlassian.com', 'Bengaluru'],
      ['Stripe', 'FinTech Infrastructure', 'DREAM', 'https://stripe.com', 'Bengaluru'],
      ['Qualcomm', 'Semiconductors', 'TIER_1', 'https://qualcomm.com', 'Hyderabad'],
      ['Microsoft', 'Cloud & Productivity', 'DREAM', 'https://microsoft.com', 'Hyderabad'],
      ['Bosch Global', 'Automotive & IoT', 'CORE', 'https://bosch.in', 'Bengaluru'],
      ['Goldman Sachs', 'Investment Banking', 'DREAM', 'https://goldmansachs.com', 'Bengaluru'],
      ['Tata Elxsi', 'Design & Technology', 'TIER_1', 'https://tataelxsi.com', 'Pune'],
      ['Zoho Corp', 'Cloud Business Suite', 'TIER_1', 'https://zoho.com', 'Chennai'],
      ['Nvidia', 'AI Computing', 'DREAM', 'https://nvidia.com', 'Pune'],
      ['Schneider Electric', 'Energy Management', 'CORE', 'https://se.com', 'Bengaluru'],
      ['Larsen & Toubro', 'Infrastructure & Core', 'CORE', 'https://larsentoubro.com', 'Mumbai'],
      ['Accenture', 'Consulting & Tech', 'TIER_2', 'https://accenture.com', 'Chennai'],
    ];
    const insertCompany = db.prepare(
      'INSERT INTO companies (name, industry, tier, website, headquarters) VALUES (?, ?, ?, ?, ?)'
    );
    const insertRecruiter = db.prepare(
      'INSERT INTO recruiters (user_id, company_id, full_name, email, phone, designation) VALUES (?, ?, ?, ?, ?, ?)'
    );

    const companyIds: number[] = [];
    const recruiterIds: number[] = [];

    companiesData.forEach(([name, industry, tier, website, hq], idx) => {
      const compRes = insertCompany.run(name, industry, tier, website, hq);
      const compId = Number(compRes.lastInsertRowid);
      companyIds.push(compId);

      const recEmail = `talent.${name.toLowerCase().replace(/[^a-z]/g, '')}@partner.com`;
      const recName = [
        'Neha Kapoor',
        'Rohan Kulkarni',
        'Siddharth Rao',
        'Priya Nair',
        'Vikram Joshi',
        'Ananya Sen',
        'Karthik Subramanian',
        'Divya Menon',
        'Aditya Verma',
        'Meera Krishnan',
        'Suresh Iyer',
        'Pooja Deshmukh',
      ][idx];
      const uRes = insertUser.run(recEmail, hashPassword('Recruiter@2026'), recName, 'RECRUITER');
      const rRes = insertRecruiter.run(
        Number(uRes.lastInsertRowid),
        compId,
        recName,
        recEmail,
        `+91-98450${String(10100 + idx * 73).slice(0, 5)}`,
        'University Relations Lead'
      );
      recruiterIds.push(Number(rRes.lastInsertRowid));
    });

    // Students across 2 academic years (2025-26 baseline & 2026-27 current)
    const departments = ['CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil'] as const;
    const deptCounts26_27 = { CSE: 34, 'AI & DS': 24, ECE: 24, EEE: 18, Mechanical: 16, Civil: 14 }; // 130 students
    const deptCounts25_26 = { CSE: 28, 'AI & DS': 18, ECE: 20, EEE: 16, Mechanical: 14, Civil: 12 }; // 108 students

    const firstNames = [
      'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
      'Diya', 'Ananya', 'Saanvi', 'Aadhya', 'Pari', 'Myra', 'Riya', 'Kavya', 'Nisha', 'Shreya',
      'Rohan', 'Karthik', 'Pranav', 'Nikhil', 'Siddharth', 'Tanvi', 'Megha', 'Sneha', 'Harsh', 'Varun',
      'Pooja', 'Dev', 'Akash', 'Manish', 'Keerthi', 'Lakshmi', 'Gaurav', 'Abhinav', 'Tanya', 'Ritika',
    ];
    const lastNames = [
      'Sharma', 'Patel', 'Reddy', 'Nair', 'Kulkarni', 'Iyer', 'Verma', 'Gupta', 'Menon', 'Rao',
      'Deshmukh', 'Joshi', 'Agarwal', 'Bose', 'Choudhary', 'Pillai', 'Bhat', 'Shetty', 'Malhotra', 'Kapoor',
    ];

    const insertStudent = db.prepare(`
      INSERT INTO students (
        user_id, roll_number, full_name, email, department,
        graduation_year, academic_year, cgpa, active_backlogs, phone, placement_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertStudentSkill = db.prepare(
      'INSERT OR IGNORE INTO student_skills (student_id, skill_id, proficiency_level) VALUES (?, ?, ?)'
    );

    interface SeededStudent {
      id: number;
      department: string;
      cgpa: number;
      backlogs: number;
      academicYear: string;
      graduationYear: number;
    }

    const seededStudents: SeededStudent[] = [];
    let studentCounter = 1;

    const createCohort = (
      academicYear: string,
      graduationYear: number,
      deptMap: Record<string, number>
    ) => {
      for (const dept of departments) {
        const count = deptMap[dept];
        for (let i = 0; i < count; i++) {
          const fname = firstNames[(studentCounter * 7 + i) % firstNames.length];
          const lname = lastNames[(studentCounter * 3 + i) % lastNames.length];
          const fullName = `${fname} ${lname}`;
          const deptCode = dept.replace(/[^A-Z]/g, '').slice(0, 3);
          const roll = `${graduationYear}${deptCode}${String(studentCounter).padStart(3, '0')}`;
          const email = `${fname.toLowerCase()}.${lname.toLowerCase()}.${studentCounter}@campus.edu`;

          // Deterministic realistic CGPA distribution (6.1 to 9.75)
          const rawCgpa = 6.2 + ((studentCounter * 37 + i * 19) % 355) / 100;
          const cgpa = Math.min(9.82, Math.round(rawCgpa * 100) / 100);
          const backlogs = cgpa < 6.8 && studentCounter % 3 === 0 ? 1 : cgpa < 6.4 ? 2 : 0;

          const uRes = insertUser.run(email, hashPassword('Student@2026'), fullName, 'STUDENT');
          const sRes = insertStudent.run(
            Number(uRes.lastInsertRowid),
            roll,
            fullName,
            email,
            dept,
            graduationYear,
            academicYear,
            cgpa,
            backlogs,
            `+91-97410${String(10000 + studentCounter).slice(-5)}`,
            'UNPLACED'
          );
          const studentId = Number(sRes.lastInsertRowid);
          seededStudents.push({
            id: studentId,
            department: dept,
            cgpa,
            backlogs,
            academicYear,
            graduationYear,
          });

          // Assign 2-3 relevant skills
          const primarySkill =
            dept === 'CSE' ? 1 :
            dept === 'AI & DS' ? 4 :
            dept === 'ECE' ? 5 :
            dept === 'EEE' ? 5 :
            dept === 'Mechanical' ? 7 : 8;
          insertStudentSkill.run(studentId, primarySkill, cgpa >= 8.2 ? 'ADVANCED' : 'INTERMEDIATE');
          insertStudentSkill.run(studentId, ((studentCounter % 3) + 2), 'INTERMEDIATE');
          insertStudentSkill.run(studentId, 10, cgpa >= 7.8 ? 'ADVANCED' : 'BEGINNER');

          studentCounter++;
        }
      }
    };

    createCohort('2026-27', 2027, deptCounts26_27);
    createCohort('2025-26', 2026, deptCounts25_26);

    // Job Drives for 2026-27 and 2025-26
    const insertDrive = db.prepare(`
      INSERT INTO job_drives (
        company_id, recruiter_id, job_role, academic_year, graduation_year,
        min_cgpa, max_backlogs, eligible_departments, salary_lpa, drive_date, drive_status, open_positions
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRound = db.prepare(
      'INSERT INTO interview_rounds (job_drive_id, round_number, round_name, round_type, scheduled_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertJobSkill = db.prepare(
      'INSERT OR IGNORE INTO job_skills (job_drive_id, skill_id, is_mandatory) VALUES (?, ?, ?)'
    );

    interface DriveSeed {
      id: number;
      companyIdx: number;
      role: string;
      academicYear: string;
      graduationYear: number;
      minCgpa: number;
      maxBacklogs: number;
      depts: string;
      salary: number;
      driveDate: string;
      status: 'ACTIVE' | 'COMPLETED' | 'UPCOMING';
      openings: number;
      selectRate: number;
    }

    const drivesSpec: Omit<DriveSeed, 'id'>[] = [
      // 2026-27 Active & Completed Drives (Aug - Dec 2026)
      { companyIdx: 0, role: 'Software Development Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 7.5, maxBacklogs: 0, depts: 'CSE,AI & DS,ECE', salary: 28.5, driveDate: '2026-08-18', status: 'COMPLETED', openings: 8, selectRate: 0.22 },
      { companyIdx: 1, role: 'Backend Platform Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 8.0, maxBacklogs: 0, depts: 'CSE,AI & DS', salary: 34.0, driveDate: '2026-09-05', status: 'COMPLETED', openings: 5, selectRate: 0.16 },
      { companyIdx: 2, role: 'Embedded Systems Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 7.2, maxBacklogs: 0, depts: 'ECE,EEE,CSE', salary: 19.5, driveDate: '2026-09-22', status: 'ACTIVE', openings: 10, selectRate: 0.25 },
      { companyIdx: 3, role: 'Cloud Solutions Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 7.8, maxBacklogs: 0, depts: 'CSE,AI & DS,ECE', salary: 26.0, driveDate: '2026-10-08', status: 'COMPLETED', openings: 9, selectRate: 0.20 },
      { companyIdx: 4, role: 'Automotive Software & IoT Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 6.8, maxBacklogs: 1, depts: 'ECE,EEE,Mechanical,CSE', salary: 11.2, driveDate: '2026-10-19', status: 'ACTIVE', openings: 14, selectRate: 0.30 },
      { companyIdx: 5, role: 'Quantitative Analyst', academicYear: '2026-27', graduationYear: 2027, minCgpa: 8.2, maxBacklogs: 0, depts: 'CSE,AI & DS', salary: 29.0, driveDate: '2026-11-04', status: 'ACTIVE', openings: 6, selectRate: 0.18 },
      { companyIdx: 6, role: 'Systems & Design Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 7.0, maxBacklogs: 0, depts: 'CSE,ECE,EEE,Mechanical', salary: 12.8, driveDate: '2026-11-12', status: 'ACTIVE', openings: 12, selectRate: 0.26 },
      { companyIdx: 7, role: 'Full Stack Product Developer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 6.8, maxBacklogs: 1, depts: 'CSE,AI & DS,ECE', salary: 14.5, driveDate: '2026-11-24', status: 'ACTIVE', openings: 11, selectRate: 0.28 },
      { companyIdx: 8, role: 'AI Systems & CUDA Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 8.1, maxBacklogs: 0, depts: 'CSE,AI & DS,ECE', salary: 32.5, driveDate: '2026-12-02', status: 'ACTIVE', openings: 5, selectRate: 0.17 },
      { companyIdx: 9, role: 'Power Systems & Automation Engineer', academicYear: '2026-27', graduationYear: 2027, minCgpa: 6.7, maxBacklogs: 1, depts: 'EEE,ECE,Mechanical', salary: 10.6, driveDate: '2026-12-06', status: 'ACTIVE', openings: 10, selectRate: 0.32 },
      { companyIdx: 10, role: 'Graduate Engineer Trainee (Core)', academicYear: '2026-27', graduationYear: 2027, minCgpa: 6.5, maxBacklogs: 1, depts: 'Civil,Mechanical,EEE', salary: 8.9, driveDate: '2026-12-09', status: 'ACTIVE', openings: 16, selectRate: 0.35 },
      { companyIdx: 11, role: 'Associate Technology Consultant', academicYear: '2026-27', graduationYear: 2027, minCgpa: 6.5, maxBacklogs: 1, depts: 'ALL', salary: 7.8, driveDate: '2026-12-10', status: 'ACTIVE', openings: 22, selectRate: 0.34 },

      // 2025-26 Historical Completed Drives
      { companyIdx: 0, role: 'Software Development Engineer', academicYear: '2025-26', graduationYear: 2026, minCgpa: 7.5, maxBacklogs: 0, depts: 'CSE,AI & DS,ECE', salary: 26.5, driveDate: '2025-09-14', status: 'COMPLETED', openings: 7, selectRate: 0.20 },
      { companyIdx: 2, role: 'VLSI Verification Engineer', academicYear: '2025-26', graduationYear: 2026, minCgpa: 7.2, maxBacklogs: 0, depts: 'ECE,EEE', salary: 18.0, driveDate: '2025-10-10', status: 'COMPLETED', openings: 8, selectRate: 0.24 },
      { companyIdx: 3, role: 'Software Engineer', academicYear: '2025-26', graduationYear: 2026, minCgpa: 7.6, maxBacklogs: 0, depts: 'CSE,AI & DS', salary: 24.5, driveDate: '2025-11-12', status: 'COMPLETED', openings: 8, selectRate: 0.22 },
      { companyIdx: 4, role: 'Embedded Controls Engineer', academicYear: '2025-26', graduationYear: 2026, minCgpa: 6.8, maxBacklogs: 1, depts: 'ECE,EEE,Mechanical', salary: 10.5, driveDate: '2025-12-05', status: 'COMPLETED', openings: 10, selectRate: 0.28 },
      { companyIdx: 10, role: 'Site & Structural Engineer', academicYear: '2025-26', graduationYear: 2026, minCgpa: 6.5, maxBacklogs: 1, depts: 'Civil,Mechanical', salary: 8.2, driveDate: '2026-01-18', status: 'COMPLETED', openings: 12, selectRate: 0.32 },
      { companyIdx: 11, role: 'Application Development Analyst', academicYear: '2025-26', graduationYear: 2026, minCgpa: 6.5, maxBacklogs: 1, depts: 'ALL', salary: 7.2, driveDate: '2026-02-11', status: 'COMPLETED', openings: 18, selectRate: 0.36 },
    ];

    const drives: (DriveSeed & { rounds: number[] })[] = drivesSpec.map((spec) => {
      const compId = companyIds[spec.companyIdx];
      const recId = recruiterIds[spec.companyIdx];
      const dRes = insertDrive.run(
        compId,
        recId,
        spec.role,
        spec.academicYear,
        spec.graduationYear,
        spec.minCgpa,
        spec.maxBacklogs,
        spec.depts,
        spec.salary,
        spec.driveDate,
        spec.status,
        spec.openings
      );
      const driveId = Number(dRes.lastInsertRowid);

      const r1 = Number(insertRound.run(driveId, 1, 'Online Coding & Aptitude', 'APTITUDE', `${spec.driveDate} 09:30:00`).lastInsertRowid);
      const r2 = Number(insertRound.run(driveId, 2, 'Technical Interview', 'TECHNICAL', `${spec.driveDate} 14:00:00`).lastInsertRowid);
      const r3 = Number(insertRound.run(driveId, 3, 'Leadership & HR Round', 'HR', `${spec.driveDate} 16:30:00`).lastInsertRowid);

      insertJobSkill.run(driveId, 1, 1);
      insertJobSkill.run(driveId, 10, 1);
      insertJobSkill.run(driveId, 3, 0);

      return { ...spec, id: driveId, rounds: [r1, r2, r3] };
    });

    // Generate authentic applications, interview results, and offers
    const insertApp = db.prepare(
      'INSERT INTO applications (student_id, job_drive_id, status, applied_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertResult = db.prepare(
      'INSERT INTO interview_results (application_id, round_id, result_status, score, interviewer_notes, evaluated_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertOffer = db.prepare(
      'INSERT INTO offers (application_id, student_id, job_drive_id, company_id, salary_lpa, offer_status, offered_at, accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const updateStudentPlaced = db.prepare(
      "UPDATE students SET placement_status = 'PLACED' WHERE id = ?"
    );

    const studentOffersCount = new Map<number, number>();
    let appSeq = 0;

    for (const drive of drives) {
      const eligible = seededStudents.filter((s) => {
        if (s.academicYear !== drive.academicYear) return false;
        if (s.cgpa < drive.minCgpa || s.backlogs > drive.maxBacklogs) return false;
        if (drive.depts === 'ALL') return true;
        return drive.depts.split(',').includes(s.department);
      });

      // Deterministically sample ~55% of eligible students to apply
      const applicants = eligible.filter((_, idx) => (idx + drive.id) % 10 < 6);
      let selectedInDrive = 0;

      applicants.forEach((student, idx) => {
        appSeq++;
        const existingOffers = studentOffersCount.get(student.id) || 0;

        // Determine realistic application status distribution
        let status: 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected' | 'Withdrawn' = 'Applied';
        const mod = (appSeq * 13 + idx * 7 + drive.id) % 100;

        const canSelect =
          selectedInDrive < drive.openings &&
          existingOffers < 2 &&
          student.cgpa >= drive.minCgpa + 0.15;

        if (canSelect && mod < Math.round(drive.selectRate * 100)) {
          status = 'Selected';
          selectedInDrive++;
        } else if (mod < 38) {
          status = 'Rejected';
        } else if (mod < 56) {
          status = 'Shortlisted';
        } else if (mod < 74) {
          status = 'Interview';
        } else if (mod < 81) {
          status = 'Withdrawn';
        } else {
          status = 'Applied';
        }

        // For completed drives, finalize Applied/Shortlisted/Interview mostly into Selected/Rejected/Shortlisted
        if (drive.status === 'COMPLETED' && (status === 'Applied' || status === 'Interview')) {
          status = mod % 2 === 0 ? 'Rejected' : 'Shortlisted';
        }

        const applyDayOffset = (idx % 5) + 1;
        const appliedDate = new Date(drive.driveDate);
        appliedDate.setDate(appliedDate.getDate() - applyDayOffset);
        const appliedAt = appliedDate.toISOString().slice(0, 19).replace('T', ' ');
        const updatedAt = `${drive.driveDate} 17:15:00`;

        const aRes = insertApp.run(student.id, drive.id, status, appliedAt, updatedAt);
        const appId = Number(aRes.lastInsertRowid);

        // Interview rounds progression
        if (status === 'Shortlisted') {
          insertResult.run(appId, drive.rounds[0], 'PASSED', 78 + (appSeq % 18), 'Strong algorithmic fundamentals', updatedAt);
        } else if (status === 'Interview') {
          insertResult.run(appId, drive.rounds[0], 'PASSED', 82 + (appSeq % 14), 'Cleared coding assessment', updatedAt);
          insertResult.run(appId, drive.rounds[1], 'PENDING', null, 'Scheduled with engineering panel', updatedAt);
        } else if (status === 'Rejected') {
          if (appSeq % 2 === 0) {
            insertResult.run(appId, drive.rounds[0], 'FAILED', 46 + (appSeq % 15), 'Below cutoff in problem solving', updatedAt);
          } else {
            insertResult.run(appId, drive.rounds[0], 'PASSED', 74, 'Cleared round 1', updatedAt);
            insertResult.run(appId, drive.rounds[1], 'FAILED', 58, 'Needs deeper system architecture depth', updatedAt);
          }
        } else if (status === 'Selected') {
          insertResult.run(appId, drive.rounds[0], 'PASSED', 88 + (appSeq % 11), 'Top 10% assessment score', updatedAt);
          insertResult.run(appId, drive.rounds[1], 'PASSED', 86 + (appSeq % 12), 'Excellent problem breakdown and code clarity', updatedAt);
          insertResult.run(appId, drive.rounds[2], 'PASSED', 91 + (appSeq % 8), 'Strong cultural alignment and communication', updatedAt);

          const offerStatus = existingOffers === 0 ? 'ACCEPTED' : 'ISSUED';
          insertOffer.run(
            appId,
            student.id,
            drive.id,
            companyIds[drive.companyIdx],
            drive.salary,
            offerStatus,
            updatedAt,
            offerStatus === 'ACCEPTED' ? updatedAt : null
          );
          updateStudentPlaced.run(student.id);
          studentOffersCount.set(student.id, existingOffers + 1);
        }
      });
    }
  });

  seedTx();
}
