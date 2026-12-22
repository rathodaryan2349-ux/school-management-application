package com.school.erp.admission;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "admission_enquiries")
public class AdmissionEnquiry extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "enquiry_number", nullable = false, length = 40)
    private String enquiryNumber;
    @Column(name = "student_name", nullable = false, length = 160)
    private String studentName;
    @Column(name = "parent_name", nullable = false, length = 160)
    private String parentName;
    @Column(length = 160)
    private String email;
    @Column(nullable = false, length = 40)
    private String phone;
    @Column(name = "target_class_id")
    private UUID targetClassId;
    @Column(name = "target_class_name", length = 80)
    private String targetClassName;
    @Column(name = "academic_year", length = 40)
    private String academicYear;
    @Column(length = 60)
    private String source = "WEBSITE";
    @Column(columnDefinition = "TEXT")
    private String notes;
    @Column(nullable = false, length = 30)
    private String status = "NEW";
    @Column(name = "follow_up_date")
    private LocalDate followUpDate;
    @Column(name = "assigned_to")
    private UUID assignedTo;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getEnquiryNumber() { return enquiryNumber; }
    public void setEnquiryNumber(String enquiryNumber) { this.enquiryNumber = enquiryNumber; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getParentName() { return parentName; }
    public void setParentName(String parentName) { this.parentName = parentName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public UUID getTargetClassId() { return targetClassId; }
    public void setTargetClassId(UUID targetClassId) { this.targetClassId = targetClassId; }
    public String getTargetClassName() { return targetClassName; }
    public void setTargetClassName(String targetClassName) { this.targetClassName = targetClassName; }
    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDate getFollowUpDate() { return followUpDate; }
    public void setFollowUpDate(LocalDate followUpDate) { this.followUpDate = followUpDate; }
    public UUID getAssignedTo() { return assignedTo; }
    public void setAssignedTo(UUID assignedTo) { this.assignedTo = assignedTo; }
}
