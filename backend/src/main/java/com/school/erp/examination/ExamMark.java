package com.school.erp.examination;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "exam_marks")
public class ExamMark extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "examination_id", nullable = false)
    private UUID examinationId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "subject_id", nullable = false)
    private UUID subjectId;
    @Column(name = "theory_marks", precision = 6, scale = 2)
    private BigDecimal theoryMarks = BigDecimal.ZERO;
    @Column(name = "practical_marks", precision = 6, scale = 2)
    private BigDecimal practicalMarks = BigDecimal.ZERO;
    @Column(name = "internal_marks", precision = 6, scale = 2)
    private BigDecimal internalMarks = BigDecimal.ZERO;
    @Column(name = "total_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal totalMarks = BigDecimal.ZERO;
    @Column(name = "max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxMarks = BigDecimal.valueOf(100);
    @Column(length = 10)
    private String grade;
    @Column(name = "is_absent", nullable = false)
    private boolean absent = false;
    @Column(nullable = false)
    private boolean verified = false;
    @Column(length = 255)
    private String remarks;
    @Column(name = "entered_by")
    private UUID enteredBy;
    @Column(name = "verified_by")
    private UUID verifiedBy;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getExaminationId() { return examinationId; }
    public void setExaminationId(UUID examinationId) { this.examinationId = examinationId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }
    public BigDecimal getTheoryMarks() { return theoryMarks; }
    public void setTheoryMarks(BigDecimal theoryMarks) { this.theoryMarks = theoryMarks; }
    public BigDecimal getPracticalMarks() { return practicalMarks; }
    public void setPracticalMarks(BigDecimal practicalMarks) { this.practicalMarks = practicalMarks; }
    public BigDecimal getInternalMarks() { return internalMarks; }
    public void setInternalMarks(BigDecimal internalMarks) { this.internalMarks = internalMarks; }
    public BigDecimal getTotalMarks() { return totalMarks; }
    public void setTotalMarks(BigDecimal totalMarks) { this.totalMarks = totalMarks; }
    public BigDecimal getMaxMarks() { return maxMarks; }
    public void setMaxMarks(BigDecimal maxMarks) { this.maxMarks = maxMarks; }
    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }
    public boolean isAbsent() { return absent; }
    public void setAbsent(boolean absent) { this.absent = absent; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public UUID getEnteredBy() { return enteredBy; }
    public void setEnteredBy(UUID enteredBy) { this.enteredBy = enteredBy; }
    public UUID getVerifiedBy() { return verifiedBy; }
    public void setVerifiedBy(UUID verifiedBy) { this.verifiedBy = verifiedBy; }
}
