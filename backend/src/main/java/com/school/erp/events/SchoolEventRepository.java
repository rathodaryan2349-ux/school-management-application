package com.school.erp.events;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SchoolEventRepository extends JpaRepository<SchoolEvent, UUID> {
    List<SchoolEvent> findBySchoolIdOrderByStartDatetimeAsc(UUID schoolId);
    List<SchoolEvent> findBySchoolIdAndPublicEventTrueOrderByStartDatetimeAsc(UUID schoolId);
}
