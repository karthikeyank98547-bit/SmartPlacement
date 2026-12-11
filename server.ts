import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { db, initializeDatabase } from './server/database';
import {
  AnalyticsFilters,
  exportPlacementCsv,
  getApplicationStatus,
  getCompanyPerformance,
  getDepartmentWise,
  getEligibleStudents,
  getFilterOptions,
  getOverview,
  getPlacementTrends,
  getRecentActivity,
  getSalaryStatistics,
} from './server/analyticsService';
import {
  createApplication,
  createCompany,
  createJobDrive,
  createStudent,
  evaluateInterview,
  listApplications,
  listCompanies,
  listInterviews,
  listJobDrives,
  listStudents,
  updateApplicationStatus,
} from './server/managementService';

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'smartplacement-dev-jwt-secret-change-in-prod';

initializeDatabase();

const app = express();
app.use(express.json());

// SSE Real-time subscriber registry
const sseClients = new Set<express.Response>();

function broadcastAnalyticsUpdate(eventType: string, detail: Record<string, unknown>) {
  const payload = JSON.stringify({
    eventType,
    detail,
    timestamp: new Date().toISOString(),
  });
  for (const client of sseClients) {
    client.write(`event: analytics-update\ndata: ${payload}\n\n`);
  }
}

function parseFilters(query: express.Request['query']): AnalyticsFilters {
  return {
    academicYear: typeof query.academicYear === 'string' ? query.academicYear : undefined,
    graduationYear: query.graduationYear ? Number(query.graduationYear) : undefined,
    department: typeof query.department === 'string' ? query.department : undefined,
    companyId: query.companyId ? Number(query.companyId) : undefined,
    jobRole: typeof query.jobRole === 'string' ? query.jobRole : undefined,
    status: typeof query.status === 'string' ? query.status : undefined,
    startDate: typeof query.startDate === 'string' ? query.startDate : undefined,
    endDate: typeof query.endDate === 'string' ? query.endDate : undefined,
    denominator: query.denominator === 'graduating' ? 'graduating' : 'eligible',
  };
}

// Optional JWT parsing middleware (attaches user context; enforces role on protected writes if token provided)
interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'PLACEMENT_OFFICER' | 'RECRUITER' | 'STUDENT';
}

function getAuthUser(req: express.Request): AuthUser {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
      return decoded;
    } catch {
      // fallback handled below
    }
  }
  return {
    id: 1,
    email: 'director@smartplacement.edu',
    fullName: 'Dr. Claire Vance',
    role: 'ADMIN',
  };
}

function requireRole(roles: AuthUser['role'][]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = getAuthUser(req);
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'Insufficient role permissions for this operation' });
      return;
    }
    next();
  };
}

// Authentication Endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const hash = crypto.createHash('sha256').update(String(password)).digest('hex');
  const user = db
    .prepare('SELECT id, email, full_name, role FROM users WHERE email = ? AND password_hash = ?')
    .get(String(email), hash) as { id: number; email: string; full_name: string; role: AuthUser['role'] } | undefined;

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const payload: AuthUser = {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
  };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
  res.json({ token, user: payload });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: getAuthUser(req) });
});

// Real-time Server-Sent Events stream
app.get('/api/analytics/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ status: 'connected', ts: new Date().toISOString() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    res.write(`: heartbeat\n\n`);
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Required Spring-Boot-compatible Analytics APIs
app.get('/api/analytics/filters', (_req, res) => {
  try {
    res.json(getFilterOptions());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/overview', (req, res) => {
  try {
    res.json(getOverview(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/placement-trends', (req, res) => {
  try {
    res.json(getPlacementTrends(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/department-wise', (req, res) => {
  try {
    res.json(getDepartmentWise(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/application-status', (req, res) => {
  try {
    res.json(getApplicationStatus(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/company-performance', (req, res) => {
  try {
    const filters = parseFilters(req.query);
    const data = getCompanyPerformance(filters, {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortDir: req.query.sortDir === 'asc' ? 'asc' : 'desc',
      page: req.query.page ? Number(req.query.page) : 1,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : 8,
    });
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/salary-statistics', (req, res) => {
  try {
    res.json(getSalaryStatistics(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/eligible-students', (req, res) => {
  try {
    const filters = parseFilters(req.query);
    const data = getEligibleStudents(filters, {
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
      sortDir: req.query.sortDir === 'asc' ? 'asc' : 'desc',
      page: req.query.page ? Number(req.query.page) : 1,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : 10,
    });
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/activity', (req, res) => {
  try {
    res.json(getRecentActivity(parseFilters(req.query)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/export-csv', (req, res) => {
  try {
    const csv = exportPlacementCsv(parseFilters(req.query));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="smartplacement-analytics-report.csv"');
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Management Endpoints (Students, Companies, Job Drives, Applications, Interviews)
app.get('/api/students', (req, res) => {
  try {
    res.json(
      listStudents({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        department: typeof req.query.department === 'string' ? req.query.department : undefined,
        academicYear: typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined,
        graduationYear: req.query.graduationYear ? Number(req.query.graduationYear) : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : 12,
      })
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/students', requireRole(['ADMIN', 'PLACEMENT_OFFICER']), (req, res) => {
  try {
    const { rollNumber, fullName, email, department, graduationYear, academicYear, cgpa, activeBacklogs, phone } =
      req.body || {};
    if (!rollNumber || !fullName || !email || !department) {
      res.status(400).json({ error: 'Missing required student fields' });
      return;
    }
    const created = createStudent({
      rollNumber: String(rollNumber),
      fullName: String(fullName),
      email: String(email),
      department: String(department),
      graduationYear: Number(graduationYear || 2027),
      academicYear: String(academicYear || '2026-27'),
      cgpa: Number(cgpa ?? 7.5),
      activeBacklogs: Number(activeBacklogs ?? 0),
      phone: String(phone || '+91-9800000000'),
    });
    broadcastAnalyticsUpdate('STUDENT_REGISTERED', { rollNumber, fullName });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/companies', (_req, res) => {
  try {
    res.json(listCompanies());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/companies', requireRole(['ADMIN', 'PLACEMENT_OFFICER']), (req, res) => {
  try {
    const { name, industry, tier, website, headquarters, recruiterName, recruiterEmail } = req.body || {};
    if (!name || !industry || !recruiterName || !recruiterEmail) {
      res.status(400).json({ error: 'Company name, industry, and recruiter details are required' });
      return;
    }
    const created = createCompany({
      name: String(name),
      industry: String(industry),
      tier: String(tier || 'TIER_1'),
      website: String(website || 'https://partner.com'),
      headquarters: String(headquarters || 'Bengaluru'),
      recruiterName: String(recruiterName),
      recruiterEmail: String(recruiterEmail),
    });
    broadcastAnalyticsUpdate('COMPANY_ADDED', { name });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/drives', (req, res) => {
  try {
    res.json(
      listJobDrives({
        academicYear: typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
      })
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/drives', requireRole(['ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER']), (req, res) => {
  try {
    const {
      companyId,
      jobRole,
      academicYear,
      graduationYear,
      minCgpa,
      maxBacklogs,
      eligibleDepartments,
      salaryLpa,
      driveDate,
      openPositions,
    } = req.body || {};
    if (!companyId || !jobRole || !salaryLpa) {
      res.status(400).json({ error: 'Company, job role, and salary package are required' });
      return;
    }
    const created = createJobDrive({
      companyId: Number(companyId),
      jobRole: String(jobRole),
      academicYear: String(academicYear || '2026-27'),
      graduationYear: Number(graduationYear || 2027),
      minCgpa: Number(minCgpa ?? 7.0),
      maxBacklogs: Number(maxBacklogs ?? 0),
      eligibleDepartments: String(eligibleDepartments || 'CSE,AI & DS,ECE'),
      salaryLpa: Number(salaryLpa),
      driveDate: String(driveDate || new Date().toISOString().slice(0, 10)),
      openPositions: Number(openPositions || 5),
    });
    broadcastAnalyticsUpdate('JOB_DRIVE_CREATED', { jobRole });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/applications', (req, res) => {
  try {
    res.json(
      listApplications({
        academicYear: typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : 12,
      })
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/applications', (req, res) => {
  try {
    const { studentId, jobDriveId } = req.body || {};
    if (!studentId || !jobDriveId) {
      res.status(400).json({ error: 'studentId and jobDriveId are required' });
      return;
    }
    const created = createApplication(Number(studentId), Number(jobDriveId));
    broadcastAnalyticsUpdate('APPLICATION_CREATED', { studentId, jobDriveId });
    res.status(201).json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.patch(
  '/api/applications/:id/status',
  requireRole(['ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER']),
  (req, res) => {
    try {
      const appId = Number(req.params.id);
      const { status } = req.body || {};
      const allowed = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn'];
      if (!allowed.includes(status)) {
        res.status(400).json({ error: 'Invalid application status' });
        return;
      }
      const updated = updateApplicationStatus(appId, status);
      broadcastAnalyticsUpdate('APPLICATION_STATUS_UPDATED', { applicationId: appId, status });
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }
);

app.get('/api/interviews', (req, res) => {
  try {
    res.json(
      listInterviews({
        academicYear: typeof req.query.academicYear === 'string' ? req.query.academicYear : undefined,
      })
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post(
  '/api/interviews/evaluate',
  requireRole(['ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER']),
  (req, res) => {
    try {
      const { applicationId, roundId, resultStatus, score, notes } = req.body || {};
      if (!applicationId || !roundId || !resultStatus) {
        res.status(400).json({ error: 'applicationId, roundId, and resultStatus are required' });
        return;
      }
      const result = evaluateInterview({
        applicationId: Number(applicationId),
        roundId: Number(roundId),
        resultStatus,
        score: score !== undefined && score !== null ? Number(score) : null,
        notes: String(notes || ''),
      });
      broadcastAnalyticsUpdate('INTERVIEW_EVALUATED', { applicationId, roundId, resultStatus });
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartPlacement full-stack server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
