package com.school.erp.attendance;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "attendance_records")
public class AttendanceRecord extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "session_id", nullable = false)
    private UUID sessionId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "class_id", nullable = false)
    private UUID classId;
    @Column(name = "section_id")
    private UUID sectionId;
    @Column(name = "subject_id")
    private UUID subjectId;
    @Column(name = "attendance_date", nullable = false)
    private LocalDate attendanceDate;
    @Column(nullable = false, length = 20)
    private String status;
    @Column(length = 255)
    private String remarks;
    @Column(nullable = false, length = 30)
    private String source = "MANUAL";
    @Column(name = "marked_by")
    private UUID markedBy;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getClassId() { return classId; }
    public void setClassId(UUID classId) { this.classId = classId; }
    public UUID getSectionId() { return sectionId; }
    public void setSectionId(UUID sectionId) { this.sectionId = sectionId; }
    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }
    public LocalDate getAttendanceDate() { return attendanceDate; }
    public void setAttendanceDate(LocalDate attendanceDate) { this.attendanceDate = attendanceDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public UUID getMarkedBy() { return markedBy; }
    public void setMarkedBy(UUID markedBy) { this.markedBy = markedBy; }
}
