package com.school.erp.staff;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StaffAttendanceRepository extends JpaRepository<StaffAttendance, UUID> {
    List<StaffAttendance> findBySchoolIdAndAttendanceDateOrderByStaffIdAsc(UUID schoolId, LocalDate date);
    List<StaffAttendance> findByStaffIdOrderByAttendanceDateDesc(UUID staffId);
    Optional<StaffAttendance> findByStaffIdAndAttendanceDate(UUID staffId, LocalDate date);
}
