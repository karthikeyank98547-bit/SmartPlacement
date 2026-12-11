package com.smartplacement.controller;

import com.smartplacement.dto.OverviewResponseDto;
import com.smartplacement.service.PlacementAnalyticsService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/analytics")
public class PlacementAnalyticsController {

    private final PlacementAnalyticsService analyticsService;
    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    public PlacementAnalyticsController(PlacementAnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLACEMENT_OFFICER', 'RECRUITER')")
    public ResponseEntity<OverviewResponseDto> getOverview(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) Integer graduationYear,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) String jobRole,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "eligible") String denominator
    ) {
        return ResponseEntity.ok(
                analyticsService.getOverview(academicYear, graduationYear, department, companyId, jobRole, status, denominator)
        );
    }

    @GetMapping("/placement-trends")
    public ResponseEntity<List<Object[]>> getTrends(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) Integer graduationYear,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Long companyId
    ) {
        return ResponseEntity.ok(analyticsService.getPlacementTrends(academicYear, graduationYear, department, companyId));
    }

    @GetMapping("/company-performance")
    public ResponseEntity<List<Object[]>> getCompanyPerformance(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(analyticsService.getCompanyPerformance(academicYear, department, search));
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAnalytics() {
        SseEmitter emitter = new SseEmitter(0L);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        return emitter;
    }
}
