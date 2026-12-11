package com.smartplacement.dto;

import java.math.BigDecimal;
import java.util.Map;

public record OverviewResponseDto(
    TotalStudentsDto totalStudents,
    EligibleStudentsDto eligibleStudents,
    TotalApplicationsDto totalApplications,
    SelectedCandidatesDto selectedCandidates,
    PlacementPercentageDto placementPercentage,
    SalaryHighlightDto salaryHighlight
) {
    public record TotalStudentsDto(long count, long previousCount, double changePercentage) {}
    public record EligibleStudentsDto(long count, double eligibilityRate) {}
    public record TotalApplicationsDto(long count, Map<String, Long> breakdown) {}
    public record SelectedCandidatesDto(long uniqueCount, long totalOffers, long multipleOffersCount) {}
    public record PlacementPercentageDto(double percentage, long denominatorValue, String denominatorLabel, double previousPercentage, double deltaPercentagePoints) {}
    public record SalaryHighlightDto(BigDecimal averageLpa, BigDecimal highestLpa) {}
}
