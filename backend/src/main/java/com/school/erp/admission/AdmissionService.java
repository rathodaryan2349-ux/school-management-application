package com.school.erp.admission;

import com.school.erp.common.AppConstants;
import com.school.erp.common.PagedResponse;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.school.SchoolService;
import com.school.erp.student.Student;
import com.school.erp.student.StudentService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class AdmissionService {

    private final AdmissionEnquiryRepository enquiryRepository;
    private final AdmissionApplicationRepository applicationRepository;
    private final SchoolService schoolService;
    private final StudentService studentService;

    public AdmissionService(AdmissionEnquiryRepository enquiryRepository,
                            AdmissionApplicationRepository applicationRepository,
                            SchoolService schoolService,
                            StudentService studentService) {
        this.enquiryRepository = enquiryRepository;
        this.applicationRepository = applicationRepository;
        this.schoolService = schoolService;
        this.studentService = studentService;
    }

    @Transactional
    public AdmissionEnquiry submitEnquiry(EnquiryRequestDto dto) {
        AdmissionEnquiry enq = new AdmissionEnquiry();
        enq.setSchoolId(AppConstants.DEFAULT_SCHOOL_ID);
        enq.setEnquiryNumber("ENQ-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        enq.setStudentName(dto.studentName().trim());
        enq.setParentName(dto.parentName().trim());
        enq.setEmail(dto.email());
        enq.setPhone(dto.phone().trim());
        enq.setTargetClassId(dto.targetClassId());
        enq.setTargetClassName(dto.targetClassName());
        enq.setAcademicYear(dto.academicYear() != null ? dto.academicYear() : "2026-2027");
        enq.setSource(dto.source() != null ? dto.source().toUpperCase() : "WEBSITE");
        enq.setNotes(dto.notes());
        enq.setStatus("NEW");
        return enquiryRepository.save(enq);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdmissionEnquiry> listEnquiries(UUID schoolId, int page, int size) {
        return PagedResponse.from(enquiryRepository.findBySchoolIdOrderByCreatedAtDesc(
                schoolId, PageRequest.of(page, Math.min(size, 100))));
    }

    @Transactional
    public AdmissionEnquiry updateEnquiryStatus(UUID schoolId, UUID id, String status, String notes, LocalDate followUpDate) {
        AdmissionEnquiry enq = enquiryRepository.findById(id)
                .filter(e -> e.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found"));
        if (status != null) enq.setStatus(status.trim().toUpperCase());
        if (notes != null) enq.setNotes(notes);
        if (followUpDate != null) enq.setFollowUpDate(followUpDate);
        return enquiryRepository.save(enq);
    }

    @Transactional
    public AdmissionApplication submitApplication(ApplicationRequestDto dto) {
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        UUID sessionId = schoolService.getCurrentSession(schoolId).getId();

        AdmissionApplication app = new AdmissionApplication();
        app.setSchoolId(schoolId);
        app.setBranchId(AppConstants.DEFAULT_BRANCH_ID);
        app.setSessionId(sessionId);
        app.setApplicationNumber("APP-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        app.setStudentFirstName(dto.studentFirstName().trim());
        app.setStudentLastName(dto.studentLastName() == null ? null : dto.studentLastName().trim());
        app.setDateOfBirth(dto.dateOfBirth());
        app.setGender(dto.gender().trim().toUpperCase());
        app.setApplyingClassId(dto.applyingClassId());
        app.setApplyingClassName(dto.applyingClassName());
        app.setPreviousSchool(dto.previousSchool());
        app.setGuardianName(dto.guardianName().trim());
        app.setGuardianRelation(dto.guardianRelation() == null ? "PARENT" : dto.guardianRelation().toUpperCase());
        app.setGuardianEmail(dto.guardianEmail().trim().toLowerCase());
        app.setGuardianPhone(dto.guardianPhone().trim());
        app.setAddress(dto.address());
        app.setStatus("SUBMITTED");
        return applicationRepository.save(app);
    }

    @Transactional(readOnly = true)
    public ApplicationStatusDto trackApplication(String applicationNumber, String guardianPhone) {
        AdmissionApplication app = applicationRepository
                .findByApplicationNumberAndGuardianPhone(applicationNumber.trim().toUpperCase(), guardianPhone.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No matching admission application found"));
        return new ApplicationStatusDto(
                app.getApplicationNumber(),
                app.getStudentFirstName() + (app.getStudentLastName() != null ? " " + app.getStudentLastName() : ""),
                app.getApplyingClassName(),
                app.getStatus(),
                app.isDocumentsVerified(),
                app.getEntranceExamDate(),
                app.getReviewRemarks(),
                app.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdmissionApplication> listApplications(UUID schoolId, String status, int page, int size) {
        var pageable = PageRequest.of(page, Math.min(size, 100));
        if (status != null && !status.isBlank()) {
            return PagedResponse.from(applicationRepository.findBySchoolIdAndStatusOrderByCreatedAtDesc(
                    schoolId, status.trim().toUpperCase(), pageable));
        }
        return PagedResponse.from(applicationRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId, pageable));
    }

    @Transactional
    public AdmissionApplication reviewApplication(UUID schoolId, UUID applicationId, UUID reviewerId, ReviewApplicationDto dto) {
        AdmissionApplication app = applicationRepository.findById(applicationId)
                .filter(a -> a.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Admission application not found"));

        if (dto.documentsVerified() != null) {
            app.setDocumentsVerified(dto.documentsVerified());
        }
        if (dto.entranceExamDate() != null) {
            app.setEntranceExamDate(dto.entranceExamDate());
        }
        if (dto.entranceScore() != null) {
            app.setEntranceScore(dto.entranceScore());
        }
        if (dto.reviewRemarks() != null) {
            app.setReviewRemarks(dto.reviewRemarks());
        }

        String nextStatus = dto.status().trim().toUpperCase();
        app.setStatus(nextStatus);
        app.setReviewedBy(reviewerId);
        app.setReviewedAt(Instant.now());

        if ("APPROVED".equals(nextStatus) && app.getAdmittedStudentId() == null) {
            if (app.getApplyingClassId() == null && dto.targetClassId() == null) {
                throw new BusinessRuleException("Target class must be assigned before approving admission");
            }
            UUID classId = dto.targetClassId() != null ? dto.targetClassId() : app.getApplyingClassId();
            Student student = studentService.registerStudent(schoolId, app.getBranchId(),
                    new StudentService.RegisterStudentDto(
                            null, null, app.getStudentFirstName(), app.getStudentLastName(),
                            app.getDateOfBirth(), app.getGender(), null,
                            app.getGuardianEmail(), app.getGuardianPhone(), app.getAddress(),
                            null, null, null, classId, dto.targetSectionId(), app.getSessionId(),
                            LocalDate.now(), app.getPreviousSchool(), null,
                            true, "Student@123",
                            app.getGuardianName(), app.getGuardianRelation(),
                            app.getGuardianEmail(), app.getGuardianPhone(),
                            true, "Parent@123"));
            app.setAdmittedStudentId(student.getId());
        }

        return applicationRepository.save(app);
    }

    public record EnquiryRequestDto(
            @NotBlank String studentName,
            @NotBlank String parentName,
            @Email String email,
            @NotBlank String phone,
            UUID targetClassId,
            String targetClassName,
            String academicYear,
            String source,
            String notes
    ) {}

    public record ApplicationRequestDto(
            @NotBlank String studentFirstName,
            String studentLastName,
            @NotNull LocalDate dateOfBirth,
            @NotBlank String gender,
            UUID applyingClassId,
            String applyingClassName,
            String previousSchool,
            @NotBlank String guardianName,
            String guardianRelation,
            @NotBlank @Email String guardianEmail,
            @NotBlank String guardianPhone,
            String address
    ) {}

    public record ReviewApplicationDto(
            @NotBlank String status,
            Boolean documentsVerified,
            LocalDate entranceExamDate,
            BigDecimal entranceScore,
            String reviewRemarks,
            UUID targetClassId,
            UUID targetSectionId
    ) {}

    public record ApplicationStatusDto(
            String applicationNumber,
            String studentName,
            String applyingClassName,
            String status,
            boolean documentsVerified,
            LocalDate entranceExamDate,
            String remarks,
            Instant submittedAt
    ) {}
}
