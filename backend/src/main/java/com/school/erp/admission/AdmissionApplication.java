package com.school.erp.admission;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "admission_applications")
public class AdmissionApplication extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "branch_id")
    private UUID branchId;
    @Column(name = "session_id")
    private UUID sessionId;
    @Column(name = "application_number", nullable = false, length = 40)
    private String applicationNumber;
    @Column(name = "student_first_name", nullable = false, length = 100)
    private String studentFirstName;
    @Column(name = "student_last_name", length = 100)
    private String studentLastName;
    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;
    @Column(nullable = false, length = 20)
    private String gender;
    @Column(name = "applying_class_id")
    private UUID applyingClassId;
    @Column(name = "applying_class_name", length = 80)
    private String applyingClassName;
    @Column(name = "previous_school", length = 200)
    private String previousSchool;
    @Column(name = "guardian_name", nullable = false, length = 160)
    private String guardianName;
    @Column(name = "guardian_relation", nullable = false, length = 40)
    private String guardianRelation = "PARENT";
    @Column(name = "guardian_email", nullable = false, length = 160)
    private String guardianEmail;
    @Column(name = "guardian_phone", nullable = false, length = 40)
    private String guardianPhone;
    @Column(columnDefinition = "TEXT")
    private String address;
    @Column(name = "documents_verified", nullable = false)
    private boolean documentsVerified = false;
    @Column(name = "entrance_exam_date")
    private LocalDate entranceExamDate;
    @Column(name = "entrance_score", precision = 6, scale = 2)
    private BigDecimal entranceScore;
    @Column(nullable = false, length = 30)
    private String status = "SUBMITTED";
    @Column(name = "review_remarks", columnDefinition = "TEXT")
    private String reviewRemarks;
    @Column(name = "reviewed_by")
    private UUID reviewedBy;
    @Column(name = "reviewed_at")
    private Instant reviewedAt;
    @Column(name = "admitted_student_id")
    private UUID admittedStudentId;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public String getApplicationNumber() { return applicationNumber; }
    public void setApplicationNumber(String applicationNumber) { this.applicationNumber = applicationNumber; }
    public String getStudentFirstName() { return studentFirstName; }
    public void setStudentFirstName(String studentFirstName) { this.studentFirstName = studentFirstName; }
    public String getStudentLastName() { return studentLastName; }
    public void setStudentLastName(String studentLastName) { this.studentLastName = studentLastName; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public UUID getApplyingClassId() { return applyingClassId; }
    public void setApplyingClassId(UUID applyingClassId) { this.applyingClassId = applyingClassId; }
    public String getApplyingClassName() { return applyingClassName; }
    public void setApplyingClassName(String applyingClassName) { this.applyingClassName = applyingClassName; }
    public String getPreviousSchool() { return previousSchool; }
    public void setPreviousSchool(String previousSchool) { this.previousSchool = previousSchool; }
    public String getGuardianName() { return guardianName; }
    public void setGuardianName(String guardianName) { this.guardianName = guardianName; }
    public String getGuardianRelation() { return guardianRelation; }
    public void setGuardianRelation(String guardianRelation) { this.guardianRelation = guardianRelation; }
    public String getGuardianEmail() { return guardianEmail; }
    public void setGuardianEmail(String guardianEmail) { this.guardianEmail = guardianEmail; }
    public String getGuardianPhone() { return guardianPhone; }
    public void setGuardianPhone(String guardianPhone) { this.guardianPhone = guardianPhone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public boolean isDocumentsVerified() { return documentsVerified; }
    public void setDocumentsVerified(boolean documentsVerified) { this.documentsVerified = documentsVerified; }
    public LocalDate getEntranceExamDate() { return entranceExamDate; }
    public void setEntranceExamDate(LocalDate entranceExamDate) { this.entranceExamDate = entranceExamDate; }
    public BigDecimal getEntranceScore() { return entranceScore; }
    public void setEntranceScore(BigDecimal entranceScore) { this.entranceScore = entranceScore; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReviewRemarks() { return reviewRemarks; }
    public void setReviewRemarks(String reviewRemarks) { this.reviewRemarks = reviewRemarks; }
    public UUID getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(UUID reviewedBy) { this.reviewedBy = reviewedBy; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public UUID getAdmittedStudentId() { return admittedStudentId; }
    public void setAdmittedStudentId(UUID admittedStudentId) { this.admittedStudentId = admittedStudentId; }
}
