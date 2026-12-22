package com.school.erp.examination;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExamMarkRepository extends JpaRepository<ExamMark, UUID> {
    List<ExamMark> findByExaminationIdAndStudentId(UUID examinationId, UUID studentId);
    List<ExamMark> findByExaminationId(UUID examinationId);
    Optional<ExamMark> findByExaminationIdAndStudentIdAndSubjectId(UUID examinationId, UUID studentId, UUID subjectId);
}
