package com.school.erp.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, UUID> {
    List<AttendanceRecord> findBySchoolIdAndClassIdAndAttendanceDateOrderByStudentIdAsc(UUID schoolId, UUID classId, LocalDate date);
    List<AttendanceRecord> findBySchoolIdAndClassIdAndAttendanceDateBetweenOrderByAttendanceDateAsc(UUID schoolId, UUID classId, LocalDate from, LocalDate to);
    List<AttendanceRecord> findByStudentIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(UUID studentId, LocalDate from, LocalDate to);
    List<AttendanceRecord> findByStudentIdOrderByAttendanceDateDesc(UUID studentId);
    Optional<AttendanceRecord> findByStudentIdAndAttendanceDateAndSubjectIdIsNull(UUID studentId, LocalDate date);
    long countBySchoolIdAndAttendanceDateAndStatus(UUID schoolId, LocalDate date, String status);
    long countBySchoolIdAndAttendanceDate(UUID schoolId, LocalDate date);
}
