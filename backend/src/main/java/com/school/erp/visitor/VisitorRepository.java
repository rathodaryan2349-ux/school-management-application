package com.school.erp.visitor;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface VisitorRepository extends JpaRepository<Visitor, UUID> {
    List<Visitor> findBySchoolIdOrderByEntryTimeDesc(UUID schoolId);
}
