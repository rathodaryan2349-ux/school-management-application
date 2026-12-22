package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ClassSubjectRepository extends JpaRepository<ClassSubject, UUID> {
    List<ClassSubject> findBySchoolIdAndClassId(UUID schoolId, UUID classId);
    List<ClassSubject> findBySchoolIdAndTeacherId(UUID schoolId, UUID teacherId);
    boolean existsByTeacherIdAndClassId(UUID teacherId, UUID classId);
}
