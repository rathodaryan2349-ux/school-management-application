package com.school.erp.studentportal;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "student_preferences")
public class StudentPreference extends BaseEntity {
    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;
    @Column(nullable = false, length = 20)
    private String theme = "light";
    @Column(name = "email_notifications", nullable = false)
    private boolean emailNotifications = true;
    @Column(name = "sms_notifications", nullable = false)
    private boolean smsNotifications = true;
    @Column(name = "exam_alerts", nullable = false)
    private boolean examAlerts = true;
    @Column(name = "assignment_alerts", nullable = false)
    private boolean assignmentAlerts = true;
    @Column(name = "fee_alerts", nullable = false)
    private boolean feeAlerts = true;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }
    public boolean isEmailNotifications() { return emailNotifications; }
    public void setEmailNotifications(boolean emailNotifications) { this.emailNotifications = emailNotifications; }
    public boolean isSmsNotifications() { return smsNotifications; }
    public void setSmsNotifications(boolean smsNotifications) { this.smsNotifications = smsNotifications; }
    public boolean isExamAlerts() { return examAlerts; }
    public void setExamAlerts(boolean examAlerts) { this.examAlerts = examAlerts; }
    public boolean isAssignmentAlerts() { return assignmentAlerts; }
    public void setAssignmentAlerts(boolean assignmentAlerts) { this.assignmentAlerts = assignmentAlerts; }
    public boolean isFeeAlerts() { return feeAlerts; }
    public void setFeeAlerts(boolean feeAlerts) { this.feeAlerts = feeAlerts; }
}
