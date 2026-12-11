package com.smartplacement.repository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Repository
public class AnalyticsNativeRepository {

    @PersistenceContext
    private EntityManager entityManager;

    public Object[] fetchOverviewAggregates(
            String academicYear,
            Integer graduationYear,
            String department,
            Long companyId,
            String jobRole,
            String status
    ) {
        String sql = """
            SELECT
              (SELECT COUNT(DISTINCT s.id)
               FROM students s
               WHERE (:academicYear IS NULL OR s.academic_year = :academicYear)
                 AND (:graduationYear IS NULL OR s.graduation_year = :graduationYear)
                 AND (:department IS NULL OR s.department = :department)) AS total_students,

              (SELECT COUNT(DISTINCT s.id)
               FROM students s
               JOIN job_drives jd
                 ON s.graduation_year = jd.graduation_year
                AND s.cgpa >= jd.min_cgpa
                AND s.active_backlogs <= jd.max_backlogs
                AND (jd.eligible_departments = 'ALL' OR FIND_IN_SET(s.department, jd.eligible_departments) > 0)
               WHERE jd.drive_status IN ('ACTIVE', 'COMPLETED')
                 AND (:academicYear IS NULL OR s.academic_year = :academicYear)
                 AND (:graduationYear IS NULL OR s.graduation_year = :graduationYear)
                 AND (:department IS NULL OR s.department = :department)
                 AND (:companyId IS NULL OR jd.company_id = :companyId)
                 AND (:jobRole IS NULL OR jd.job_role = :jobRole)) AS eligible_students,

              COUNT(a.id) AS total_applications,
              COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS unique_selected_students,
              COUNT(o.id) AS total_offers_issued,
              ROUND(AVG(o.salary_lpa), 2) AS avg_salary_lpa,
              MAX(o.salary_lpa) AS highest_salary_lpa
            FROM applications a
            JOIN students s ON a.student_id = s.id
            JOIN job_drives jd ON a.job_drive_id = jd.id
            LEFT JOIN offers o ON o.application_id = a.id
            WHERE (:academicYear IS NULL OR s.academic_year = :academicYear)
              AND (:graduationYear IS NULL OR s.graduation_year = :graduationYear)
              AND (:department IS NULL OR s.department = :department)
              AND (:companyId IS NULL OR jd.company_id = :companyId)
              AND (:jobRole IS NULL OR jd.job_role = :jobRole)
              AND (:status IS NULL OR a.status = :status)
        """;

        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("academicYear", academicYear);
        query.setParameter("graduationYear", graduationYear);
        query.setParameter("department", department);
        query.setParameter("companyId", companyId);
        query.setParameter("jobRole", jobRole);
        query.setParameter("status", status);
        return (Object[]) query.getSingleResult();
    }

    @SuppressWarnings("unchecked")
    public List<Object[]> fetchPlacementTrends(String academicYear, Integer graduationYear, String department, Long companyId) {
        String sql = """
            SELECT
              DATE_FORMAT(a.applied_at, '%Y-%m') AS month_key,
              COUNT(a.id) AS applications,
              COUNT(CASE WHEN a.status IN ('Shortlisted', 'Interview', 'Selected') THEN 1 END) AS shortlisted,
              COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS selected_students
            FROM applications a
            JOIN students s ON a.student_id = s.id
            JOIN job_drives jd ON a.job_drive_id = jd.id
            WHERE (:academicYear IS NULL OR s.academic_year = :academicYear)
              AND (:graduationYear IS NULL OR s.graduation_year = :graduationYear)
              AND (:department IS NULL OR s.department = :department)
              AND (:companyId IS NULL OR jd.company_id = :companyId)
            GROUP BY DATE_FORMAT(a.applied_at, '%Y-%m')
            ORDER BY month_key ASC
        """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("academicYear", academicYear);
        query.setParameter("graduationYear", graduationYear);
        query.setParameter("department", department);
        query.setParameter("companyId", companyId);
        return query.getResultList();
    }

    @SuppressWarnings("unchecked")
    public List<Object[]> fetchCompanyPerformance(String academicYear, String department, String search) {
        String sql = """
            SELECT
              c.id,
              c.name,
              c.industry,
              c.tier,
              COUNT(a.id) AS total_applications,
              COUNT(CASE WHEN a.status IN ('Shortlisted', 'Interview', 'Selected') THEN 1 END) AS shortlisted_candidates,
              COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS selected_candidates,
              ROUND((COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) * 100.0) / NULLIF(COUNT(a.id), 0), 2) AS selection_pct,
              ROUND(AVG(jd.salary_lpa), 2) AS avg_package_lpa,
              MAX(jd.salary_lpa) AS max_package_lpa
            FROM companies c
            JOIN job_drives jd ON jd.company_id = c.id
            LEFT JOIN applications a ON a.job_drive_id = jd.id
            LEFT JOIN students s ON a.student_id = s.id
            WHERE (:academicYear IS NULL OR jd.academic_year = :academicYear)
              AND (:department IS NULL OR s.department = :department)
              AND (:search IS NULL OR c.name LIKE CONCAT('%', :search, '%'))
            GROUP BY c.id, c.name, c.industry, c.tier
            HAVING COUNT(jd.id) > 0
            ORDER BY total_applications DESC
        """;
        Query query = entityManager.createNativeQuery(sql);
        query.setParameter("academicYear", academicYear);
        query.setParameter("department", department);
        query.setParameter("search", search);
        return query.getResultList();
    }
}
