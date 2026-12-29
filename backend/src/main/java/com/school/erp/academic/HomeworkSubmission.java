package com.school.erp.academic;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "homework_submissions")
public class HomeworkSubmission {
    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;
    @Column(name = "homework_id", nullable = false)
    private UUID homeworkId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "submission_text", columnDefinition = "TEXT")
    private String submissionText;
    @Column(name = "attachment_url", length = 500)
    private String attachmentUrl;
    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;
    @Column(precision = 6, scale = 2)
    private BigDecimal score;
    @Column(name = "teacher_feedback", columnDefinition = "TEXT")
    private String teacherFeedback;
    @Column(nullable = false, length = 30)
    private String status = "SUBMITTED";
    @Column(name = "checked_by")
    private UUID checkedBy;
    @Column(name = "checked_at")
    private Instant checkedAt;
    @Column(name = "resubmission_allowed", nullable = false)
    private boolean resubmissionAllowed = false;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void prePersist() {
        if (id == null) id = UUID.randomUUID();
        Instant now = Instant.now();
        if (submittedAt == null) submittedAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    protected void preUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getHomeworkId() { return homeworkId; }
    public void setHomeworkId(UUID homeworkId) { this.homeworkId = homeworkId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public String getSubmissionText() { return submissionText; }
    public void setSubmissionText(String submissionText) { this.submissionText = submissionText; }
    public String getAttachmentUrl() { return attachmentUrl; }
    public void setAttachmentUrl(String attachmentUrl) { this.attachmentUrl = attachmentUrl; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public BigDecimal getScore() { return score; }
    public void setScore(BigDecimal score) { this.score = score; }
    public String getTeacherFeedback() { return teacherFeedback; }
    public void setTeacherFeedback(String teacherFeedback) { this.teacherFeedback = teacherFeedback; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getCheckedBy() { return checkedBy; }
    public void setCheckedBy(UUID checkedBy) { this.checkedBy = checkedBy; }
    public Instant getCheckedAt() { return checkedAt; }
    public void setCheckedAt(Instant checkedAt) { this.checkedAt = checkedAt; }
    public boolean isResubmissionAllowed() { return resubmissionAllowed; }
    public void setResubmissionAllowed(boolean resubmissionAllowed) { this.resubmissionAllowed = resubmissionAllowed; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
