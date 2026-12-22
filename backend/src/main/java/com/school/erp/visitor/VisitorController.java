package com.school.erp.visitor;

import com.school.erp.common.ApiResponse;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/visitors")
public class VisitorController {

    private final VisitorRepository visitorRepository;
    private final IncidentReportRepository incidentRepository;

    public VisitorController(VisitorRepository visitorRepository, IncidentReportRepository incidentRepository) {
        this.visitorRepository = visitorRepository;
        this.incidentRepository = incidentRepository;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<List<Visitor>> listVisitors(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(visitorRepository.findBySchoolIdOrderByEntryTimeDesc(principal.getSchoolId()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','RECEPTIONIST')")
    public ApiResponse<Visitor> checkIn(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VisitorDto dto) {
        Visitor v = new Visitor();
        v.setSchoolId(principal.getSchoolId());
        v.setPassNumber("GATE-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        v.setVisitorName(dto.visitorName().trim());
        v.setPhone(dto.phone().trim());
        v.setPurpose(dto.purpose().trim());
        v.setPersonToMeet(dto.personToMeet());
        v.setIdProofType(dto.idProofType());
        v.setIdProofNumber(dto.idProofNumber());
        v.setStatus("CHECKED_IN");
        v.setRecordedBy(principal.getUserId());
        return ApiResponse.ok("Visitor checked in", visitorRepository.save(v));
    }

    @PatchMapping("/{id}/checkout")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','RECEPTIONIST')")
    public ApiResponse<Visitor> checkOut(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        Visitor v = visitorRepository.findById(id)
                .filter(x -> x.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Visitor pass not found"));
        v.setExitTime(Instant.now());
        v.setStatus("CHECKED_OUT");
        return ApiResponse.ok("Visitor checked out", visitorRepository.save(v));
    }

    @GetMapping("/incidents")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<List<IncidentReport>> listIncidents(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(incidentRepository.findBySchoolIdOrderByCreatedAtDesc(principal.getSchoolId()));
    }

    @PostMapping("/incidents")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<IncidentReport> reportIncident(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody IncidentDto dto) {
        IncidentReport report = new IncidentReport();
        report.setSchoolId(principal.getSchoolId());
        report.setTitle(dto.title().trim());
        report.setCategory(dto.category() == null ? "SAFETY" : dto.category().toUpperCase());
        report.setDescription(dto.description().trim());
        report.setSeverity(dto.severity() == null ? "LOW" : dto.severity().toUpperCase());
        report.setReportedBy(principal.getUserId());
        return ApiResponse.ok("Incident logged", incidentRepository.save(report));
    }

    public record VisitorDto(@NotBlank String visitorName, @NotBlank String phone, @NotBlank String purpose, String personToMeet, String idProofType, String idProofNumber) {}
    public record IncidentDto(@NotBlank String title, String category, @NotBlank String description, String severity) {}
}
