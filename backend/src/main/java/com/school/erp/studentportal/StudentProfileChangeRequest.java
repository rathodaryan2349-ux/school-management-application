package com.school.erp.studentportal;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "student_profile_change_requests")
public class StudentProfileChangeRequest extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "requested_by_user_id", nullable = false)
    private UUID requestedByUserId;
    @Column(name = "field_name", nullable = false, length = 80)
    private String fieldName;
    @Column(name = "current_value", columnDefinition = "TEXT")
    private String currentValue;
    @Column(name = "requested_value", nullable = false, columnDefinition = "TEXT")
    private String requestedValue;
    @Column(columnDefinition = "TEXT")
    private String reason;
    @Column(nullable = false, length = 30)
    private String status = "PENDING";
    @Column(name = "reviewed_by")
    private UUID reviewedBy;
    @Column(name = "review_remarks", columnDefinition = "TEXT")
    private String reviewRemarks;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getRequestedByUserId() { return requestedByUserId; }
    public void setRequestedByUserId(UUID requestedByUserId) { this.requestedByUserId = requestedByUserId; }
    public String getFieldName() { return fieldName; }
    public void setFieldName(String fieldName) { this.fieldName = fieldName; }
    public String getCurrentValue() { return currentValue; }
    public void setCurrentValue(String currentValue) { this.currentValue = currentValue; }
    public String getRequestedValue() { return requestedValue; }
    public void setRequestedValue(String requestedValue) { this.requestedValue = requestedValue; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(UUID reviewedBy) { this.reviewedBy = reviewedBy; }
    public String getReviewRemarks() { return reviewRemarks; }
    public void setReviewRemarks(String reviewRemarks) { this.reviewRemarks = reviewRemarks; }
}
