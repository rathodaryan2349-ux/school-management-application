package com.school.erp.studentportal;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "certificate_requests")
public class CertificateRequest extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "requester_user_id", nullable = false)
    private UUID requesterUserId;
    @Column(name = "certificate_type", nullable = false, length = 50)
    private String certificateType;
    @Column(nullable = false, length = 255)
    private String purpose;
    @Column(columnDefinition = "TEXT")
    private String notes;
    @Column(nullable = false, length = 30)
    private String status = "PENDING";
    @Column(name = "certificate_id")
    private UUID certificateId;
    @Column(name = "reviewed_by")
    private UUID reviewedBy;
    @Column(name = "review_remarks", columnDefinition = "TEXT")
    private String reviewRemarks;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getRequesterUserId() { return requesterUserId; }
    public void setRequesterUserId(UUID requesterUserId) { this.requesterUserId = requesterUserId; }
    public String getCertificateType() { return certificateType; }
    public void setCertificateType(String certificateType) { this.certificateType = certificateType; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getCertificateId() { return certificateId; }
    public void setCertificateId(UUID certificateId) { this.certificateId = certificateId; }
    public UUID getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(UUID reviewedBy) { this.reviewedBy = reviewedBy; }
    public String getReviewRemarks() { return reviewRemarks; }
    public void setReviewRemarks(String reviewRemarks) { this.reviewRemarks = reviewRemarks; }
}
