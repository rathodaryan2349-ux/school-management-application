package com.school.erp.certificates;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.school.erp.common.ApiResponse;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/certificates")
public class CertificateController {

    private final CertificateRepository certificateRepository;
    private final StudentRepository studentRepository;
    private final SchoolService schoolService;
    private final SecurityGuard securityGuard;

    public CertificateController(CertificateRepository certificateRepository,
                                 StudentRepository studentRepository,
                                 SchoolService schoolService,
                                 SecurityGuard securityGuard) {
        this.certificateRepository = certificateRepository;
        this.studentRepository = studentRepository;
        this.schoolService = schoolService;
        this.securityGuard = securityGuard;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Certificate>> listCertificates(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID studentId) {
        if (studentId != null) {
            if (!securityGuard.canAccessStudent(principal, studentId)) {
                throw new UnauthorizedAccessException("Not authorized");
            }
            return ApiResponse.ok(certificateRepository.findByStudentIdOrderByCreatedAtDesc(studentId));
        }
        if (principal.hasRole("STUDENT") || principal.hasRole("PARENT")) {
            return ApiResponse.ok(securityGuard.getLinkedStudentIds(principal).stream()
                    .flatMap(id -> certificateRepository.findByStudentIdOrderByCreatedAtDesc(id).stream())
                    .toList());
        }
        return ApiResponse.ok(certificateRepository.findBySchoolIdOrderByCreatedAtDesc(principal.getSchoolId()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Certificate> issueCertificate(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody IssueCertificateDto dto) {
        studentRepository.findById(dto.studentId())
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Certificate cert = new Certificate();
        cert.setSchoolId(principal.getSchoolId());
        cert.setStudentId(dto.studentId());
        cert.setCertificateType(dto.certificateType().trim().toUpperCase());
        cert.setCertificateNumber("CERT-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        cert.setVerificationCode("VRF-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
        cert.setIssueDate(LocalDate.now());
        cert.setPurpose(dto.purpose());
        cert.setRemarks(dto.remarks());
        cert.setIssuedBy(principal.getUserId());
        return ApiResponse.ok("Certificate issued", certificateRepository.save(cert));
    }

    @GetMapping("/verify/{code}")
    public ApiResponse<CertificateVerificationDto> verifyPublic(@PathVariable String code) {
        Certificate cert = certificateRepository.findByVerificationCode(code.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid certificate verification code"));
        Student student = studentRepository.findById(cert.getStudentId()).orElse(null);
        return ApiResponse.ok(new CertificateVerificationDto(
                true, cert.getCertificateNumber(), cert.getCertificateType(),
                student != null ? student.getFullName() : "Student",
                student != null ? student.getAdmissionNumber() : "",
                cert.getIssueDate(), cert.getStatus()));
    }

    @GetMapping("/{id}/pdf")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> downloadPdf(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        Certificate cert = certificateRepository.findById(id)
                .filter(c -> c.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found"));
        if (!securityGuard.canAccessStudent(principal, cert.getStudentId())) {
            throw new UnauthorizedAccessException("Not authorized");
        }
        Student student = studentRepository.findById(cert.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        School school = schoolService.getSchoolProfile(principal.getSchoolId());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font heading = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(16, 39, 68));
            Font sub = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, new Color(30, 94, 255));
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK);
            doc.add(new Paragraph(school.getName(), heading));
            doc.add(new Paragraph(cert.getCertificateType() + " CERTIFICATE", sub));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Certificate No: " + cert.getCertificateNumber(), body));
            doc.add(new Paragraph("Issue Date: " + cert.getIssueDate(), body));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("This is to certify that " + student.getFullName()
                    + " (Admission No: " + student.getAdmissionNumber() + ", DOB: " + student.getDateOfBirth()
                    + ") is a bona fide student of " + school.getName() + ".", body));
            if (cert.getPurpose() != null && !cert.getPurpose().isBlank()) {
                doc.add(new Paragraph("Purpose: " + cert.getPurpose(), body));
            }
            if (cert.getRemarks() != null && !cert.getRemarks().isBlank()) {
                doc.add(new Paragraph("Remarks: " + cert.getRemarks(), body));
            }
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Verification Code: " + cert.getVerificationCode(), body));
            doc.close();
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + cert.getCertificateNumber() + ".pdf\"")
                    .body(out.toByteArray());
        } catch (Exception e) {
            throw new IllegalStateException("Failed to build certificate PDF", e);
        }
    }

    public record IssueCertificateDto(@NotNull UUID studentId, @NotBlank String certificateType, String purpose, String remarks) {}
    public record CertificateVerificationDto(boolean valid, String certificateNumber, String certificateType, String studentName, String admissionNumber, LocalDate issueDate, String status) {}
}
