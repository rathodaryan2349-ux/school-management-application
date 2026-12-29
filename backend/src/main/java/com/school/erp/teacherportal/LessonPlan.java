package com.school.erp.teacherportal;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "lesson_plans")
public class LessonPlan extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "session_id", nullable = false)
    private UUID sessionId;
    @Column(name = "class_id", nullable = false)
    private UUID classId;
    @Column(name = "subject_id", nullable = false)
    private UUID subjectId;
    @Column(name = "teacher_id", nullable = false)
    private UUID teacherId;
    @Column(name = "chapter_name", nullable = false, length = 180)
    private String chapterName;
    @Column(nullable = false, length = 220)
    private String topic;
    @Column(name = "learning_objectives", nullable = false, columnDefinition = "TEXT")
    private String learningObjectives;
    @Column(name = "teaching_methodology", columnDefinition = "TEXT")
    private String teachingMethodology;
    @Column(name = "required_resources", columnDefinition = "TEXT")
    private String requiredResources;
    @Column(name = "planned_date", nullable = false)
    private LocalDate plannedDate;
    @Column(name = "plan_scope", nullable = false, length = 30)
    private String planScope = "DAILY";
    @Column(nullable = false, length = 30)
    private String status = "PLANNED";
    @Column(name = "teacher_notes", columnDefinition = "TEXT")
    private String teacherNotes;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public UUID getClassId() { return classId; }
    public void setClassId(UUID classId) { this.classId = classId; }
    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }
    public UUID getTeacherId() { return teacherId; }
    public void setTeacherId(UUID teacherId) { this.teacherId = teacherId; }
    public String getChapterName() { return chapterName; }
    public void setChapterName(String chapterName) { this.chapterName = chapterName; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getLearningObjectives() { return learningObjectives; }
    public void setLearningObjectives(String learningObjectives) { this.learningObjectives = learningObjectives; }
    public String getTeachingMethodology() { return teachingMethodology; }
    public void setTeachingMethodology(String teachingMethodology) { this.teachingMethodology = teachingMethodology; }
    public String getRequiredResources() { return requiredResources; }
    public void setRequiredResources(String requiredResources) { this.requiredResources = requiredResources; }
    public LocalDate getPlannedDate() { return plannedDate; }
    public void setPlannedDate(LocalDate plannedDate) { this.plannedDate = plannedDate; }
    public String getPlanScope() { return planScope; }
    public void setPlanScope(String planScope) { this.planScope = planScope; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getTeacherNotes() { return teacherNotes; }
    public void setTeacherNotes(String teacherNotes) { this.teacherNotes = teacherNotes; }
}
