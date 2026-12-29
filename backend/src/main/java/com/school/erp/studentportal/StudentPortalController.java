package com.school.erp.studentportal;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/student-portal")
public class StudentPortalController {

    private final StudentPortalService portalService;

    public StudentPortalController(StudentPortalService portalService) {
        this.portalService = portalService;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<StudentPortalService.StudentDashboardDto> dashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getDashboard(principal));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<StudentPortalService.StudentProfileResponseDto> profile(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getProfile(principal));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<Student> updatePermittedProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentPortalService.UpdatePermittedProfileDto dto) {
        return ApiResponse.ok("Contact information updated", portalService.updatePermittedProfile(principal, dto));
    }

    @PostMapping("/profile/photo")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<Student> uploadPhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Profile photograph uploaded", portalService.uploadPhoto(principal, file));
    }

    @GetMapping("/photo/{studentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> viewPhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID studentId) {
        StudentPortalService.PhotoDownload photo = portalService.loadPhoto(principal, studentId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
                .body(photo.resource());
    }

    @PostMapping("/profile/change-requests")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<StudentProfileChangeRequest> requestProfileChange(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentPortalService.ProfileChangeDto dto) {
        return ApiResponse.ok("Change request sent for administrator review",
                portalService.submitProfileChangeRequest(principal, dto));
    }

    @GetMapping("/admin/profile/change-requests")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<StudentProfileChangeRequest>> listAllProfileChangeRequests(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAllChangeRequests(principal.getSchoolId()));
    }

    @PatchMapping("/admin/profile/change-requests/{id}/review")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<StudentProfileChangeRequest> reviewProfileChange(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody StudentPortalService.ReviewDecisionDto dto) {
        return ApiResponse.ok("Change request reviewed", portalService.reviewChangeRequest(principal, id, dto));
    }

    @GetMapping("/academics")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<StudentPortalService.StudentAcademicsOverviewDto> academics(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getStudentAcademics(principal));
    }

    @GetMapping("/transport")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<StudentPortalService.StudentTransportDto> transport(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getStudentTransport(principal));
    }

    @GetMapping("/recipients")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<List<StudentPortalService.RecipientOptionDto>> authorizedRecipients(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAuthorizedRecipients(principal));
    }

    @GetMapping("/library/requests")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<List<LibraryBookRequest>> myBookRequests(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listMyBookRequests(principal));
    }

    @PostMapping("/library/requests")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<LibraryBookRequest> requestBook(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentPortalService.CreateBookRequestDto dto) {
        return ApiResponse.ok("Library book request submitted", portalService.createBookRequest(principal, dto));
    }

    @PatchMapping("/admin/library/requests/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','LIBRARIAN')")
    public ApiResponse<LibraryBookRequest> reviewBookRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam String status) {
        return ApiResponse.ok("Book request updated", portalService.reviewBookRequest(principal, id, status));
    }

    @GetMapping("/certificates/requests")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<List<CertificateRequest>> myCertificateRequests(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listMyCertificateRequests(principal));
    }

    @PostMapping("/certificates/requests")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<CertificateRequest> requestCertificate(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentPortalService.CreateCertificateRequestDto dto) {
        return ApiResponse.ok("Certificate request submitted", portalService.createCertificateRequest(principal, dto));
    }

    @GetMapping("/admin/certificates/requests")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<CertificateRequest>> allCertificateRequests(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAllCertificateRequests(principal.getSchoolId()));
    }

    @PatchMapping("/admin/certificates/requests/{id}/review")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<CertificateRequest> reviewCertificateRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody StudentPortalService.ReviewDecisionDto dto) {
        return ApiResponse.ok("Certificate request processed", portalService.reviewCertificateRequest(principal, id, dto));
    }

    @GetMapping("/support/tickets")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<SupportTicket>> myTickets(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listMySupportTickets(principal));
    }

    @PostMapping("/support/tickets")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<SupportTicket> createTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentPortalService.CreateSupportTicketDto dto) {
        return ApiResponse.ok("Support ticket created", portalService.createSupportTicket(principal, dto));
    }

    @GetMapping("/admin/support/tickets")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<List<SupportTicket>> allTickets(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAllSupportTickets(principal.getSchoolId()));
    }

    @PatchMapping("/admin/support/tickets/{id}/reply")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<SupportTicket> replyTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody StudentPortalService.SupportReplyDto dto) {
        return ApiResponse.ok("Ticket reply posted", portalService.replySupportTicket(principal, id, dto));
    }

    @GetMapping("/preferences")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<StudentPreference> getPreferences(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getOrCreatePreferences(principal));
    }

    @PutMapping("/preferences")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<StudentPreference> updatePreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody StudentPortalService.PreferencesDto dto) {
        return ApiResponse.ok("Preferences updated", portalService.updatePreferences(principal, dto));
    }
}
