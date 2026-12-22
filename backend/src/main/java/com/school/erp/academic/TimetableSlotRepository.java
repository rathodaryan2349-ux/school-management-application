package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TimetableSlotRepository extends JpaRepository<TimetableSlot, UUID> {
    List<TimetableSlot> findBySchoolIdAndClassIdOrderByDayOfWeekAscPeriodNumberAsc(UUID schoolId, UUID classId);
    List<TimetableSlot> findBySchoolIdAndTeacherIdOrderByDayOfWeekAscPeriodNumberAsc(UUID schoolId, UUID teacherId);
    List<TimetableSlot> findBySchoolIdOrderByDayOfWeekAscPeriodNumberAsc(UUID schoolId);
}
