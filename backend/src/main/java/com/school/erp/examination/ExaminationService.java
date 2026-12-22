package com.school.erp.examination;

import com.school.erp.academic.Subject;
import com.school.erp.academic.SubjectRepository;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ExaminationService {

    private final ExaminationRepository examRepository;
    private final GradeScaleRepository gradeScaleRepository;
    private final ExamScheduleRepository scheduleRepository;
    private final ExamMarkRepository markRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final SchoolService schoolService;
    private final SecurityGuard securityGuard;

    public ExaminationService(ExaminationRepository examRepository,
                              GradeScaleRepository gradeScaleRepository,
                              ExamScheduleRepository scheduleRepository,
                              ExamMarkRepository markRepository,
                              StudentRepository studentRepository,
                              SubjectRepository subjectRepository,
                              SchoolService schoolService,
                              SecurityGuard securityGuard) {
        this.examRepository = examRepository;
        this.gradeScaleRepository = gradeScaleRepository;
        this.scheduleRepository = scheduleRepository;
        this.markRepository = markRepository;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.schoolService = schoolService;
        this.securityGuard = securityGuard;
    }

    @Transactional(readOnly = true)
    public List<Examination> listExaminations(UUID schoolId, boolean publishedOnly) {
        return publishedOnly
                ? examRepository.findBySchoolIdAndPublishedTrueOrderByStartDateDesc(schoolId)
                : examRepository.findBySchoolIdOrderByStartDateDesc(schoolId);
    }

    @Transactional
    public Examination createExamination(UUID schoolId, CreateExamDto dto) {
        if (dto.endDate().isBefore(dto.startDate())) {
            throw new BusinessRuleException("Exam end date cannot be before start date");
        }
        UUID sessionId = dto.sessionId() != null ? dto.sessionId() : schoolService.getCurrentSession(schoolId).getId();
        Examination exam = new Examination();
        exam.setSchoolId(schoolId);
        exam.setSessionId(sessionId);
        exam.setName(dto.name().trim());
        exam.setExamType(dto.examType() == null ? "TERM" : dto.examType().toUpperCase());
        exam.setStartDate(dto.startDate());
        exam.setEndDate(dto.endDate());
        exam.setDescription(dto.description());
        exam.setPublished(false);
        return examRepository.save(exam);
    }

    @Transactional
    public Examination togglePublish(UUID schoolId, UUID examId, boolean published) {
        Examination exam = examRepository.findById(examId)
                .filter(e -> e.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found"));
        exam.setPublished(published);
        return examRepository.save(exam);
    }

    @Transactional(readOnly = true)
    public List<ExamSchedule> listSchedules(UUID examId, UUID classId) {
        return classId != null
                ? scheduleRepository.findByExaminationIdAndClassIdOrderByExamDateAsc(examId, classId)
                : scheduleRepository.findByExaminationIdOrderByExamDateAsc(examId);
    }

    @Transactional
    public ExamSchedule addSchedule(UUID schoolId, UUID examId, ExamScheduleDto dto) {
        examRepository.findById(examId)
                .filter(e -> e.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found"));
        ExamSchedule schedule = new ExamSchedule();
        schedule.setExaminationId(examId);
        schedule.setClassId(dto.classId());
        schedule.setSubjectId(dto.subjectId());
        schedule.setExamDate(dto.examDate());
        schedule.setStartTime(dto.startTime());
        schedule.setEndTime(dto.endTime());
        schedule.setMaxMarks(dto.maxMarks() != null ? dto.maxMarks() : BigDecimal.valueOf(100));
        schedule.setPassingMarks(dto.passingMarks() != null ? dto.passingMarks() : BigDecimal.valueOf(35));
        schedule.setRoomNumber(dto.roomNumber());
        return scheduleRepository.save(schedule);
    }

    @Transactional
    public List<ExamMark> saveMarks(UserPrincipal principal, UUID examId, List<MarkEntryDto> entries) {
        Examination exam = examRepository.findById(examId)
                .filter(e -> e.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found"));
        List<GradeScale> scales = gradeScaleRepository.findBySchoolIdOrderByMinPercentageDesc(principal.getSchoolId());

        return entries.stream().map(dto -> {
            ExamMark mark = markRepository
                    .findByExaminationIdAndStudentIdAndSubjectId(exam.getId(), dto.studentId(), dto.subjectId())
                    .orElseGet(ExamMark::new);
            mark.setSchoolId(principal.getSchoolId());
            mark.setExaminationId(exam.getId());
            mark.setStudentId(dto.studentId());
            mark.setSubjectId(dto.subjectId());
            mark.setAbsent(dto.absent());

            BigDecimal maxMarks = dto.maxMarks() != null ? dto.maxMarks() : BigDecimal.valueOf(100);
            BigDecimal theory = dto.absent() ? BigDecimal.ZERO : nz(dto.theoryMarks());
            BigDecimal practical = dto.absent() ? BigDecimal.ZERO : nz(dto.practicalMarks());
            BigDecimal internal = dto.absent() ? BigDecimal.ZERO : nz(dto.internalMarks());
            BigDecimal total = theory.add(practical).add(internal);
            if (total.compareTo(maxMarks) > 0) {
                throw new BusinessRuleException("Total marks cannot exceed max marks (" + maxMarks + ")");
            }
            mark.setTheoryMarks(theory);
            mark.setPracticalMarks(practical);
            mark.setInternalMarks(internal);
            mark.setTotalMarks(total);
            mark.setMaxMarks(maxMarks);
            mark.setGrade(dto.absent() ? "AB" : computeGrade(total, maxMarks, scales));
            mark.setRemarks(dto.remarks());
            mark.setEnteredBy(principal.getUserId());
            mark.setVerified(dto.verified());
            if (dto.verified()) {
                mark.setVerifiedBy(principal.getUserId());
            }
            return markRepository.save(mark);
        }).toList();
    }

    @Transactional(readOnly = true)
    public ReportCardDto getStudentReportCard(UserPrincipal principal, UUID examId, UUID studentId) {
        if (!securityGuard.canAccessStudent(principal, studentId)) {
            throw new UnauthorizedAccessException("Not authorized to view this report card");
        }
        Examination exam = examRepository.findById(examId)
                .filter(e -> e.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found"));
        if ((principal.hasRole("STUDENT") || principal.hasRole("PARENT")) && !exam.isPublished()) {
            throw new BusinessRuleException("Results for this examination have not been published yet");
        }
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(principal.getSchoolId())
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));

        List<ExamMark> marks = markRepository.findByExaminationIdAndStudentId(examId, studentId);
        BigDecimal grandTotal = marks.stream().map(ExamMark::getTotalMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal grandMax = marks.stream().map(ExamMark::getMaxMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pct = grandMax.compareTo(BigDecimal.ZERO) == 0
                ? BigDecimal.ZERO
                : grandTotal.multiply(BigDecimal.valueOf(100)).divide(grandMax, 2, RoundingMode.HALF_UP);
        List<GradeScale> scales = gradeScaleRepository.findBySchoolIdOrderByMinPercentageDesc(principal.getSchoolId());
        String overallGrade = computeGradeFromPercent(pct, scales);

        List<SubjectMarkView> lines = marks.stream()
                .map(m -> new SubjectMarkView(
                        m.getSubjectId(),
                        subjectNames.getOrDefault(m.getSubjectId(), "Subject"),
                        m.getTheoryMarks(), m.getPracticalMarks(), m.getInternalMarks(),
                        m.getTotalMarks(), m.getMaxMarks(), m.getGrade(), m.isAbsent(), m.isVerified(), m.getRemarks()))
                .toList();

        return new ReportCardDto(exam.getId(), exam.getName(), student.getId(), student.getAdmissionNumber(),
                student.getFullName(), grandTotal, grandMax, pct, overallGrade, lines);
    }

    @Transactional(readOnly = true)
    public List<GradeScale> listGradeScales(UUID schoolId) {
        return gradeScaleRepository.findBySchoolIdOrderByMinPercentageDesc(schoolId);
    }

    @Transactional(readOnly = true)
    public List<ExamMark> listExamMarks(UUID examId) {
        return markRepository.findByExaminationId(examId);
    }

    private BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private String computeGrade(BigDecimal total, BigDecimal max, List<GradeScale> scales) {
        if (max.compareTo(BigDecimal.ZERO) <= 0) return "N/A";
        BigDecimal pct = total.multiply(BigDecimal.valueOf(100)).divide(max, 2, RoundingMode.HALF_UP);
        return computeGradeFromPercent(pct, scales);
    }

    private String computeGradeFromPercent(BigDecimal pct, List<GradeScale> scales) {
        for (GradeScale gs : scales) {
            if (pct.compareTo(gs.getMinPercentage()) >= 0 && pct.compareTo(gs.getMaxPercentage()) <= 0) {
                return gs.getGrade();
            }
        }
        return pct.compareTo(BigDecimal.valueOf(35)) >= 0 ? "PASS" : "E";
    }

    public record CreateExamDto(UUID sessionId, @NotBlank String name, String examType, @NotNull LocalDate startDate, @NotNull LocalDate endDate, String description) {}
    public record ExamScheduleDto(@NotNull UUID classId, @NotNull UUID subjectId, @NotNull LocalDate examDate, LocalTime startTime, LocalTime endTime, BigDecimal maxMarks, BigDecimal passingMarks, String roomNumber) {}
    public record MarkEntryDto(@NotNull UUID studentId, @NotNull UUID subjectId, BigDecimal theoryMarks, BigDecimal practicalMarks, BigDecimal internalMarks, BigDecimal maxMarks, boolean absent, boolean verified, String remarks) {}
    public record SubjectMarkView(UUID subjectId, String subjectName, BigDecimal theoryMarks, BigDecimal practicalMarks, BigDecimal internalMarks, BigDecimal totalMarks, BigDecimal maxMarks, String grade, boolean absent, boolean verified, String remarks) {}
    public record ReportCardDto(UUID examinationId, String examinationName, UUID studentId, String admissionNumber, String studentName, BigDecimal totalMarks, BigDecimal maxMarks, BigDecimal percentage, String overallGrade, List<SubjectMarkView> subjects) {}
}
