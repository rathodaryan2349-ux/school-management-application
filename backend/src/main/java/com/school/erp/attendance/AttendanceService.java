package com.school.erp.attendance;

import com.school.erp.audit.AuditService;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class AttendanceService {

    private final AttendanceRecordRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final SchoolService schoolService;
    private final SecurityGuard securityGuard;
    private final AuditService auditService;

    public AttendanceService(AttendanceRecordRepository attendanceRepository,
                             StudentRepository studentRepository,
                             SchoolService schoolService,
                             SecurityGuard securityGuard,
                             AuditService auditService) {
        this.attendanceRepository = attendanceRepository;
        this.studentRepository = studentRepository;
        this.schoolService = schoolService;
        this.securityGuard = securityGuard;
        this.auditService = auditService;
    }

    @Transactional
    public List<AttendanceRecord> markClassAttendance(UserPrincipal principal, BulkAttendanceDto dto) {
        if (!securityGuard.canAccessClass(principal, dto.classId())) {
            throw new UnauthorizedAccessException("Not authorized to mark attendance for this class");
        }
        if (Boolean.TRUE.equals(dto.preventDuplicate())) {
            List<AttendanceRecord> existing = attendanceRepository
                    .findBySchoolIdAndClassIdAndAttendanceDateOrderByStudentIdAsc(principal.getSchoolId(), dto.classId(), dto.date());
            boolean hasMatch = existing.stream().anyMatch(r -> dto.subjectId() == null ? r.getSubjectId() == null : dto.subjectId().equals(r.getSubjectId()));
            if (hasMatch) {
                throw new BusinessRuleException("Attendance for this class and date is already submitted. Switch to Edit Attendance mode to modify it.");
            }
        }
        UUID sessionId = schoolService.getCurrentSession(principal.getSchoolId()).getId();
        List<AttendanceRecord> saved = new ArrayList<>();
        for (StudentMarkItem item : dto.records()) {
            AttendanceRecord rec = dto.subjectId() == null
                    ? attendanceRepository.findByStudentIdAndAttendanceDateAndSubjectIdIsNull(item.studentId(), dto.date())
                            .orElseGet(AttendanceRecord::new)
                    : new AttendanceRecord();
            rec.setSchoolId(principal.getSchoolId());
            rec.setSessionId(sessionId);
            rec.setStudentId(item.studentId());
            rec.setClassId(dto.classId());
            rec.setSectionId(dto.sectionId());
            rec.setSubjectId(dto.subjectId());
            rec.setAttendanceDate(dto.date());
            rec.setStatus(item.status().trim().toUpperCase());
            rec.setRemarks(item.remarks());
            rec.setSource(dto.source() == null ? "MANUAL" : dto.source().toUpperCase());
            rec.setMarkedBy(principal.getUserId());
            saved.add(attendanceRepository.save(rec));
        }
        long presentCount = saved.stream().filter(r -> "PRESENT".equals(r.getStatus())).count();
        auditService.log(principal.getSchoolId(), principal.getUserId(), principal.getUsername(),
                "CLASS_ATTENDANCE_SAVED", "ATTENDANCE", dto.classId().toString(),
                "Date " + dto.date() + ": " + presentCount + "/" + saved.size() + " present", null);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<AttendanceRecord> getClassAttendance(UserPrincipal principal, UUID classId, LocalDate date) {
        if (!securityGuard.canAccessClass(principal, classId)) {
            throw new UnauthorizedAccessException("Not authorized to view attendance for this class");
        }
        return attendanceRepository.findBySchoolIdAndClassIdAndAttendanceDateOrderByStudentIdAsc(
                principal.getSchoolId(), classId, date);
    }

    @Transactional(readOnly = true)
    public StudentAttendanceSummary getStudentAttendance(UserPrincipal principal, UUID studentId, LocalDate from, LocalDate to) {
        if (!securityGuard.canAccessStudent(principal, studentId)) {
            throw new UnauthorizedAccessException("Not authorized to view attendance for this student");
        }
        List<AttendanceRecord> records = (from != null && to != null)
                ? attendanceRepository.findByStudentIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(studentId, from, to)
                : attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(studentId);
        long total = records.size();
        long present = records.stream().filter(r -> "PRESENT".equals(r.getStatus()) || "LATE".equals(r.getStatus())).count();
        long late = records.stream().filter(r -> "LATE".equals(r.getStatus())).count();
        long absent = records.stream().filter(r -> "ABSENT".equals(r.getStatus())).count();
        long leave = records.stream().filter(r -> "LEAVE".equals(r.getStatus())).count();
        double percentage = total == 0 ? 100.0 : Math.round((present * 1000.0 / total)) / 10.0;
        return new StudentAttendanceSummary(studentId, total, present, absent, leave, late, percentage, percentage < 75.0, records);
    }

    @Transactional(readOnly = true)
    public byte[] exportStudentAttendanceCsv(UserPrincipal principal, UUID studentId, LocalDate from, LocalDate to) {
        StudentAttendanceSummary summary = getStudentAttendance(principal, studentId, from, to);
        Student student = studentRepository.findById(studentId).orElse(null);
        StringBuilder sb = new StringBuilder();
        sb.append("Admission No,Student Name,Date,Status,Remarks,Source\n");
        String adm = student != null ? student.getAdmissionNumber() : "";
        String name = student != null ? student.getFullName().replace(",", " ") : "";
        for (AttendanceRecord r : summary.records()) {
            String rem = r.getRemarks() == null ? "" : r.getRemarks().replace(",", " ").replace("\n", " ");
            sb.append(adm).append(',').append(name).append(',').append(r.getAttendanceDate())
                    .append(',').append(r.getStatus()).append(',').append(rem)
                    .append(',').append(r.getSource()).append('\n');
        }
        return sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public List<LowAttendanceAlert> getLowAttendanceAlerts(UUID schoolId, double thresholdPercent) {
        List<Student> activeStudents = studentRepository.findAll().stream()
                .filter(s -> s.getSchoolId().equals(schoolId) && s.getDeletedAt() == null && "ACTIVE".equals(s.getStatus()))
                .toList();
        List<LowAttendanceAlert> alerts = new ArrayList<>();
        for (Student s : activeStudents) {
            List<AttendanceRecord> recs = attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(s.getId());
            if (!recs.isEmpty()) {
                long present = recs.stream().filter(r -> "PRESENT".equals(r.getStatus()) || "LATE".equals(r.getStatus())).count();
                double pct = Math.round((present * 1000.0 / recs.size())) / 10.0;
                if (pct < thresholdPercent) {
                    alerts.add(new LowAttendanceAlert(s.getId(), s.getAdmissionNumber(), s.getFullName(), recs.size(), present, pct));
                }
            }
        }
        return alerts;
    }

    public record StudentMarkItem(@NotNull UUID studentId, @NotBlank String status, String remarks) {}

    public record BulkAttendanceDto(
            @NotNull UUID classId,
            UUID sectionId,
            UUID subjectId,
            @NotNull LocalDate date,
            String source,
            @NotEmpty List<@Valid StudentMarkItem> records,
            Boolean preventDuplicate
    ) {}

    public record StudentAttendanceSummary(
            UUID studentId, long totalDays, long presentDays, long absentDays, long leaveDays, long lateDays,
            double percentage, boolean lowAttendanceAlert, List<AttendanceRecord> records
    ) {}

    public record LowAttendanceAlert(
            UUID studentId, String admissionNumber, String studentName,
            long totalDays, long presentDays, double percentage
    ) {}
}
