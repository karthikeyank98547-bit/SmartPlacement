package com.smartplacement.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "students")
public class Student {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "roll_number", nullable = false, unique = true)
    private String rollNumber;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String department;

    @Column(name = "graduation_year", nullable = false)
    private Integer graduationYear;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal cgpa;

    @Column(name = "active_backlogs", nullable = false)
    private Integer activeBacklogs;

    @Column(name = "placement_status", nullable = false)
    private String placementStatus;

    public Long getId() { return id; }
    public String getRollNumber() { return rollNumber; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getDepartment() { return department; }
    public Integer getGraduationYear() { return graduationYear; }
    public String getAcademicYear() { return academicYear; }
    public BigDecimal getCgpa() { return cgpa; }
    public Integer getActiveBacklogs() { return activeBacklogs; }
    public String getPlacementStatus() { return placementStatus; }
}
