package com.school.erp.examination;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExamScheduleRepository extends JpaRepository<ExamSchedule, UUID> {
    List<ExamSchedule> findByExaminationIdOrderByExamDateAsc(UUID examinationId);
    List<ExamSchedule> findByExaminationIdAndClassIdOrderByExamDateAsc(UUID examinationId, UUID classId);
}
