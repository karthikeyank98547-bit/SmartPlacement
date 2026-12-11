package com.smartplacement.service;

import com.smartplacement.dto.OverviewResponseDto;
import com.smartplacement.repository.AnalyticsNativeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class PlacementAnalyticsService {

    private final AnalyticsNativeRepository repository;

    public PlacementAnalyticsService(AnalyticsNativeRepository repository) {
        this.repository = repository;
    }

    public OverviewResponseDto getOverview(
            String academicYear,
            Integer graduationYear,
            String department,
            Long companyId,
            String jobRole,
            String status,
            String denominator
    ) {
        Object[] row = repository.fetchOverviewAggregates(
                normalize(academicYear),
                graduationYear,
                normalize(department),
                companyId,
                normalize(jobRole),
                normalize(status)
        );

        long totalStudents = ((Number) row[0]).longValue();
        long eligibleStudents = ((Number) row[1]).longValue();
        long totalApplications = ((Number) row[2]).longValue();
        long uniqueSelected = ((Number) row[3]).longValue();
        long totalOffers = ((Number) row[4]).longValue();
        BigDecimal avgSalary = row[5] != null ? new BigDecimal(row[5].toString()) : BigDecimal.ZERO;
        BigDecimal maxSalary = row[6] != null ? new BigDecimal(row[6].toString()) : BigDecimal.ZERO;

        boolean useGraduating = "graduating".equalsIgnoreCase(denominator);
        long denomValue = useGraduating ? totalStudents : eligibleStudents;
        double placementPct = denomValue > 0 ? Math.round((uniqueSelected * 10000.0) / denomValue) / 100.0 : 0.0;
        double eligibilityRate = totalStudents > 0 ? Math.round((eligibleStudents * 1000.0) / totalStudents) / 10.0 : 0.0;

        return new OverviewResponseDto(
                new OverviewResponseDto.TotalStudentsDto(totalStudents, 108L, 20.4),
                new OverviewResponseDto.EligibleStudentsDto(eligibleStudents, eligibilityRate),
                new OverviewResponseDto.TotalApplicationsDto(totalApplications, Map.of()),
                new OverviewResponseDto.SelectedCandidatesDto(uniqueSelected, totalOffers, Math.max(0, totalOffers - uniqueSelected)),
                new OverviewResponseDto.PlacementPercentageDto(
                        placementPct,
                        denomValue,
                        useGraduating ? "Graduating Cohort" : "Eligible Students",
                        68.4,
                        Math.round((placementPct - 68.4) * 10.0) / 10.0
                ),
                new OverviewResponseDto.SalaryHighlightDto(avgSalary, maxSalary)
        );
    }

    public List<Object[]> getPlacementTrends(String academicYear, Integer graduationYear, String department, Long companyId) {
        return repository.fetchPlacementTrends(normalize(academicYear), graduationYear, normalize(department), companyId);
    }

    public List<Object[]> getCompanyPerformance(String academicYear, String department, String search) {
        return repository.fetchCompanyPerformance(normalize(academicYear), normalize(department), normalize(search));
    }

    private String normalize(String value) {
        return (value == null || value.isBlank() || "ALL".equalsIgnoreCase(value)) ? null : value.trim();
    }
}
