package com.school.erp.student;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "enrollments")
public class Enrollment extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "session_id", nullable = false)
    private UUID sessionId;
    @Column(name = "class_id", nullable = false)
    private UUID classId;
    @Column(name = "section_id")
    private UUID sectionId;
    @Column(name = "roll_number", length = 30)
    private String rollNumber;
    @Column(nullable = false, length = 30)
    private String status = "ENROLLED";
    @Column(name = "promoted_from_id")
    private UUID promotedFromId;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public UUID getClassId() { return classId; }
    public void setClassId(UUID classId) { this.classId = classId; }
    public UUID getSectionId() { return sectionId; }
    public void setSectionId(UUID sectionId) { this.sectionId = sectionId; }
    public String getRollNumber() { return rollNumber; }
    public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getPromotedFromId() { return promotedFromId; }
    public void setPromotedFromId(UUID promotedFromId) { this.promotedFromId = promotedFromId; }
}
