package com.school.erp.teacherportal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LessonPlanRepository extends JpaRepository<LessonPlan, UUID> {
    List<LessonPlan> findBySchoolIdAndTeacherIdOrderByPlannedDateDesc(UUID schoolId, UUID teacherId);
    List<LessonPlan> findBySchoolIdAndClassIdOrderByPlannedDateDesc(UUID schoolId, UUID classId);
}
