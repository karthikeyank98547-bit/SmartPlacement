-- SmartPlacement MySQL 8+ Normalized Relational Schema, Indexes, Views & Stored Procedures

CREATE DATABASE IF NOT EXISTS smartplacement;
USE smartplacement;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role ENUM('ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER', 'STUDENT') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    roll_number VARCHAR(32) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    department ENUM('CSE', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil') NOT NULL,
    graduation_year INT NOT NULL,
    academic_year VARCHAR(16) NOT NULL,
    cgpa DECIMAL(4,2) NOT NULL CHECK (cgpa >= 0.00 AND cgpa <= 10.00),
    active_backlogs INT NOT NULL DEFAULT 0 CHECK (active_backlogs >= 0),
    phone VARCHAR(24) NOT NULL,
    placement_status ENUM('UNPLACED', 'PLACED', 'OPTED_OUT') NOT NULL DEFAULT 'UNPLACED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_students_cohort (academic_year, graduation_year, department),
    INDEX idx_students_eligibility (cgpa, active_backlogs, graduation_year)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS companies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    industry VARCHAR(120) NOT NULL,
    tier ENUM('TIER_1', 'TIER_2', 'CORE', 'DREAM') NOT NULL,
    website VARCHAR(255) NOT NULL,
    headquarters VARCHAR(120) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recruiters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    company_id BIGINT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    phone VARCHAR(24) NOT NULL,
    designation VARCHAR(120) NOT NULL,
    CONSTRAINT fk_recruiter_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_recruiter_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS job_drives (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    company_id BIGINT NOT NULL,
    recruiter_id BIGINT NOT NULL,
    job_role VARCHAR(160) NOT NULL,
    academic_year VARCHAR(16) NOT NULL,
    graduation_year INT NOT NULL,
    min_cgpa DECIMAL(4,2) NOT NULL CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
    max_backlogs INT NOT NULL DEFAULT 0 CHECK (max_backlogs >= 0),
    eligible_departments VARCHAR(255) NOT NULL,
    salary_lpa DECIMAL(6,2) NOT NULL CHECK (salary_lpa > 0),
    drive_date DATE NOT NULL,
    drive_status ENUM('UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    open_positions INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_drive_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_drive_recruiter FOREIGN KEY (recruiter_id) REFERENCES recruiters(id) ON DELETE CASCADE,
    INDEX idx_drives_filters (academic_year, graduation_year, drive_status, company_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    job_drive_id BIGINT NOT NULL,
    status ENUM('Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn') NOT NULL DEFAULT 'Applied',
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_drive (student_id, job_drive_id),
    CONSTRAINT fk_app_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_app_drive FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE,
    INDEX idx_app_status_date (status, applied_at),
    INDEX idx_app_drive_student (job_drive_id, student_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_rounds (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_drive_id BIGINT NOT NULL,
    round_number INT NOT NULL,
    round_name VARCHAR(120) NOT NULL,
    round_type ENUM('APTITUDE', 'TECHNICAL', 'SYSTEM_DESIGN', 'HR') NOT NULL,
    scheduled_at DATETIME NOT NULL,
    UNIQUE KEY uq_drive_round (job_drive_id, round_number),
    CONSTRAINT fk_round_drive FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL,
    round_id BIGINT NOT NULL,
    result_status ENUM('PENDING', 'PASSED', 'FAILED', 'NO_SHOW') NOT NULL DEFAULT 'PENDING',
    score DECIMAL(5,2) NULL,
    interviewer_notes TEXT NULL,
    evaluated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_app_round (application_id, round_id),
    CONSTRAINT fk_result_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_result_round FOREIGN KEY (round_id) REFERENCES interview_rounds(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS offers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT NOT NULL UNIQUE,
    student_id BIGINT NOT NULL,
    job_drive_id BIGINT NOT NULL,
    company_id BIGINT NOT NULL,
    salary_lpa DECIMAL(6,2) NOT NULL CHECK (salary_lpa > 0),
    offer_status ENUM('ISSUED', 'ACCEPTED', 'DECLINED') NOT NULL DEFAULT 'ISSUED',
    offered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    accepted_at DATETIME NULL,
    CONSTRAINT fk_offer_app FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    CONSTRAINT fk_offer_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_offer_drive FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE,
    CONSTRAINT fk_offer_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_offers_student (student_id, offer_status),
    INDEX idx_offers_company (company_id, salary_lpa)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS skills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(80) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_skills (
    student_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    proficiency_level ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NOT NULL,
    PRIMARY KEY (student_id, skill_id),
    CONSTRAINT fk_ss_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_ss_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS job_skills (
    job_drive_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (job_drive_id, skill_id),
    CONSTRAINT fk_js_drive FOREIGN KEY (job_drive_id) REFERENCES job_drives(id) ON DELETE CASCADE,
    CONSTRAINT fk_js_skill FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Reporting Views
CREATE OR REPLACE VIEW v_department_placement_summary AS
SELECT
    s.academic_year,
    s.graduation_year,
    s.department,
    COUNT(DISTINCT s.id) AS total_students,
    COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) AS placed_students,
    ROUND((COUNT(DISTINCT CASE WHEN a.status = 'Selected' THEN a.student_id END) * 100.0) / NULLIF(COUNT(DISTINCT s.id), 0), 2) AS cohort_placement_pct,
    ROUND(AVG(o.salary_lpa), 2) AS avg_package_lpa
FROM students s
LEFT JOIN applications a ON a.student_id = s.id
LEFT JOIN offers o ON o.application_id = a.id
GROUP BY s.academic_year, s.graduation_year, s.department;

-- Stored Procedure for Transactional Placement Offer Issuance
DELIMITER //
CREATE PROCEDURE sp_finalize_candidate_selection(
    IN p_application_id BIGINT
)
BEGIN
    DECLARE v_student_id BIGINT;
    DECLARE v_drive_id BIGINT;
    DECLARE v_company_id BIGINT;
    DECLARE v_salary DECIMAL(6,2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
    SELECT a.student_id, a.job_drive_id, jd.company_id, jd.salary_lpa
      INTO v_student_id, v_drive_id, v_company_id, v_salary
      FROM applications a
      JOIN job_drives jd ON a.job_drive_id = jd.id
     WHERE a.id = p_application_id
     FOR UPDATE;

    UPDATE applications SET status = 'Selected', updated_at = NOW() WHERE id = p_application_id;
    UPDATE students SET placement_status = 'PLACED' WHERE id = v_student_id;

    INSERT INTO offers (application_id, student_id, job_drive_id, company_id, salary_lpa, offer_status, offered_at, accepted_at)
    VALUES (p_application_id, v_student_id, v_drive_id, v_company_id, v_salary, 'ACCEPTED', NOW(), NOW())
    ON DUPLICATE KEY UPDATE offer_status = 'ACCEPTED', accepted_at = NOW();

    COMMIT;
END //
DELIMITER ;
