package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HomeworkSubmissionRepository extends JpaRepository<HomeworkSubmission, UUID> {
    List<HomeworkSubmission> findByHomeworkIdOrderBySubmittedAtDesc(UUID homeworkId);
    Optional<HomeworkSubmission> findByHomeworkIdAndStudentId(UUID homeworkId, UUID studentId);
    List<HomeworkSubmission> findByStudentIdOrderBySubmittedAtDesc(UUID studentId);
}
