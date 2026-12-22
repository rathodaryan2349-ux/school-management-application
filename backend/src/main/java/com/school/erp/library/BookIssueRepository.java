package com.school.erp.library;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface BookIssueRepository extends JpaRepository<BookIssue, UUID> {
    List<BookIssue> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
    List<BookIssue> findByBorrowerUserIdOrderByCreatedAtDesc(UUID borrowerUserId);
}
