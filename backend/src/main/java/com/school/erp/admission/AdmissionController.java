package com.school.erp.admission;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.PagedResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class AdmissionController {

    private final AdmissionService admissionService;

    public AdmissionController(AdmissionService admissionService) {
        this.admissionService = admissionService;
    }

    @PostMapping("/public/enquiries")
    public ApiResponse<AdmissionEnquiry> submitPublicEnquiry(@Valid @RequestBody AdmissionService.EnquiryRequestDto dto) {
        return ApiResponse.ok("Enquiry submitted successfully", admissionService.submitEnquiry(dto));
    }

    @PostMapping("/public/admissions")
    public ApiResponse<AdmissionApplication> submitPublicApplication(@Valid @RequestBody AdmissionService.ApplicationRequestDto dto) {
        return ApiResponse.ok("Admission application submitted", admissionService.submitApplication(dto));
    }

    @GetMapping("/public/admissions/track")
    public ApiResponse<AdmissionService.ApplicationStatusDto> trackApplication(
            @RequestParam String applicationNumber,
            @RequestParam String phone) {
        return ApiResponse.ok(admissionService.trackApplication(applicationNumber, phone));
    }

    @GetMapping("/admissions/enquiries")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<PagedResponse<AdmissionEnquiry>> listEnquiries(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(admissionService.listEnquiries(principal.getSchoolId(), page, size));
    }

    @PatchMapping("/admissions/enquiries/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','RECEPTIONIST')")
    public ApiResponse<AdmissionEnquiry> updateEnquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String notes,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate followUpDate) {
        return ApiResponse.ok("Enquiry updated",
                admissionService.updateEnquiryStatus(principal.getSchoolId(), id, status, notes, followUpDate));
    }

    @GetMapping("/admissions/applications")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<PagedResponse<AdmissionApplication>> listApplications(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(admissionService.listApplications(principal.getSchoolId(), status, page, size));
    }

    @PatchMapping("/admissions/applications/{id}/review")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<AdmissionApplication> reviewApplication(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody AdmissionService.ReviewApplicationDto dto) {
        return ApiResponse.ok("Application reviewed",
                admissionService.reviewApplication(principal.getSchoolId(), id, principal.getUserId(), dto));
    }
}
