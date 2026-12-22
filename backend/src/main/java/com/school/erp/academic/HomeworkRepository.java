package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface HomeworkRepository extends JpaRepository<Homework, UUID> {
    List<Homework> findBySchoolIdAndClassIdOrderByDueDateDesc(UUID schoolId, UUID classId);
    List<Homework> findBySchoolIdAndTeacherIdOrderByDueDateDesc(UUID schoolId, UUID teacherId);
    List<Homework> findBySchoolIdOrderByDueDateDesc(UUID schoolId);
}
