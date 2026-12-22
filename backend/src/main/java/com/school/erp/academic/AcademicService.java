package com.school.erp.academic;

import com.school.erp.common.AppConstants;
import com.school.erp.common.FileStorageService;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.school.SchoolService;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class AcademicService {

    private final DepartmentRepository departmentRepository;
    private final SchoolClassRepository classRepository;
    private final SectionRepository sectionRepository;
    private final SubjectRepository subjectRepository;
    private final ClassSubjectRepository classSubjectRepository;
    private final TimetableSlotRepository timetableSlotRepository;
    private final SyllabusItemRepository syllabusRepository;
    private final HomeworkRepository homeworkRepository;
    private final HomeworkSubmissionRepository submissionRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final StaffRepository staffRepository;
    private final StudentRepository studentRepository;
    private final SchoolService schoolService;
    private final FileStorageService fileStorageService;

    public AcademicService(DepartmentRepository departmentRepository,
                           SchoolClassRepository classRepository,
                           SectionRepository sectionRepository,
                           SubjectRepository subjectRepository,
                           ClassSubjectRepository classSubjectRepository,
                           TimetableSlotRepository timetableSlotRepository,
                           SyllabusItemRepository syllabusRepository,
                           HomeworkRepository homeworkRepository,
                           HomeworkSubmissionRepository submissionRepository,
                           StudyMaterialRepository studyMaterialRepository,
                           StaffRepository staffRepository,
                           StudentRepository studentRepository,
                           SchoolService schoolService,
                           FileStorageService fileStorageService) {
        this.departmentRepository = departmentRepository;
        this.classRepository = classRepository;
        this.sectionRepository = sectionRepository;
        this.subjectRepository = subjectRepository;
        this.classSubjectRepository = classSubjectRepository;
        this.timetableSlotRepository = timetableSlotRepository;
        this.syllabusRepository = syllabusRepository;
        this.homeworkRepository = homeworkRepository;
        this.submissionRepository = submissionRepository;
        this.studyMaterialRepository = studyMaterialRepository;
        this.staffRepository = staffRepository;
        this.studentRepository = studentRepository;
        this.schoolService = schoolService;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public List<Department> listDepartments(UUID schoolId) {
        return departmentRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId);
    }

    @Transactional
    public Department createDepartment(UUID schoolId, DepartmentDto dto) {
        Department d = new Department();
        d.setSchoolId(schoolId);
        d.setCode(dto.code().trim().toUpperCase());
        d.setName(dto.name().trim());
        d.setDescription(dto.description());
        return departmentRepository.save(d);
    }

    @Transactional(readOnly = true)
    public List<SchoolClass> listClasses(UUID schoolId) {
        return classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId != null ? schoolId : AppConstants.DEFAULT_SCHOOL_ID);
    }

    @Transactional
    public SchoolClass createClass(UUID schoolId, UUID branchId, ClassDto dto) {
        SchoolClass sc = new SchoolClass();
        sc.setSchoolId(schoolId);
        sc.setBranchId(branchId);
        sc.setCode(dto.code().trim().toUpperCase());
        sc.setName(dto.name().trim());
        sc.setGradeOrder(dto.gradeOrder());
        sc.setDescription(dto.description());
        return classRepository.save(sc);
    }

    @Transactional(readOnly = true)
    public List<Section> listSections(UUID schoolId, UUID classId) {
        if (classId != null) {
            return sectionRepository.findBySchoolIdAndClassIdAndActiveTrueOrderByNameAsc(schoolId, classId);
        }
        return sectionRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId);
    }

    @Transactional
    public Section createSection(UUID schoolId, SectionDto dto) {
        Section s = new Section();
        s.setSchoolId(schoolId);
        s.setClassId(dto.classId());
        s.setName(dto.name().trim().toUpperCase());
        s.setRoomNumber(dto.roomNumber());
        s.setCapacity(dto.capacity() > 0 ? dto.capacity() : 40);
        s.setClassTeacherId(dto.classTeacherId());
        return sectionRepository.save(s);
    }

    @Transactional(readOnly = true)
    public List<Subject> listSubjects(UUID schoolId) {
        return subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId != null ? schoolId : AppConstants.DEFAULT_SCHOOL_ID);
    }

    @Transactional
    public Subject createSubject(UUID schoolId, SubjectDto dto) {
        Subject sub = new Subject();
        sub.setSchoolId(schoolId);
        sub.setDepartmentId(dto.departmentId());
        sub.setCode(dto.code().trim().toUpperCase());
        sub.setName(dto.name().trim());
        sub.setSubjectType(dto.subjectType() == null ? "CORE" : dto.subjectType().toUpperCase());
        sub.setMaxMarks(dto.maxMarks() != null ? dto.maxMarks() : BigDecimal.valueOf(100));
        sub.setPassingMarks(dto.passingMarks() != null ? dto.passingMarks() : BigDecimal.valueOf(35));
        sub.setDescription(dto.description());
        return subjectRepository.save(sub);
    }

    @Transactional(readOnly = true)
    public List<ClassSubject> listClassSubjects(UUID schoolId, UUID classId, UUID teacherId) {
        if (teacherId != null) {
            return classSubjectRepository.findBySchoolIdAndTeacherId(schoolId, teacherId);
        }
        return classSubjectRepository.findBySchoolIdAndClassId(schoolId, classId);
    }

    @Transactional
    public ClassSubject assignSubjectToClass(UUID schoolId, ClassSubjectDto dto) {
        UUID sessionId = dto.sessionId() != null ? dto.sessionId() : schoolService.getCurrentSession(schoolId).getId();
        ClassSubject cs = new ClassSubject();
        cs.setSchoolId(schoolId);
        cs.setSessionId(sessionId);
        cs.setClassId(dto.classId());
        cs.setSectionId(dto.sectionId());
        cs.setSubjectId(dto.subjectId());
        cs.setTeacherId(dto.teacherId());
        cs.setPeriodsPerWeek(dto.periodsPerWeek() > 0 ? dto.periodsPerWeek() : 5);
        return classSubjectRepository.save(cs);
    }

    @Transactional(readOnly = true)
    public List<TimetableSlot> getTimetable(UUID schoolId, UUID classId, UUID teacherId) {
        if (classId != null) {
            return timetableSlotRepository.findBySchoolIdAndClassIdOrderByDayOfWeekAscPeriodNumberAsc(schoolId, classId);
        }
        if (teacherId != null) {
            return timetableSlotRepository.findBySchoolIdAndTeacherIdOrderByDayOfWeekAscPeriodNumberAsc(schoolId, teacherId);
        }
        return timetableSlotRepository.findBySchoolIdOrderByDayOfWeekAscPeriodNumberAsc(schoolId);
    }

    @Transactional
    public TimetableSlot createTimetableSlot(UUID schoolId, TimetableSlotDto dto) {
        UUID sessionId = dto.sessionId() != null ? dto.sessionId() : schoolService.getCurrentSession(schoolId).getId();
        TimetableSlot slot = new TimetableSlot();
        slot.setSchoolId(schoolId);
        slot.setSessionId(sessionId);
        slot.setClassId(dto.classId());
        slot.setSectionId(dto.sectionId());
        slot.setSubjectId(dto.subjectId());
        slot.setTeacherId(dto.teacherId());
        slot.setDayOfWeek(dto.dayOfWeek().trim().toUpperCase());
        slot.setPeriodNumber(dto.periodNumber());
        slot.setStartTime(dto.startTime());
        slot.setEndTime(dto.endTime());
        slot.setRoomNumber(dto.roomNumber());
        return timetableSlotRepository.save(slot);
    }

    @Transactional(readOnly = true)
    public List<SyllabusItem> listSyllabus(UUID schoolId, UUID classId) {
        return classId != null
                ? syllabusRepository.findBySchoolIdAndClassIdOrderByUnitNumberAsc(schoolId, classId)
                : syllabusRepository.findBySchoolIdOrderByClassIdAscUnitNumberAsc(schoolId);
    }

    @Transactional
    public SyllabusItem createSyllabusItem(UUID schoolId, SyllabusDto dto) {
        UUID sessionId = schoolService.getCurrentSession(schoolId).getId();
        SyllabusItem item = new SyllabusItem();
        item.setSchoolId(schoolId);
        item.setSessionId(sessionId);
        item.setClassId(dto.classId());
        item.setSubjectId(dto.subjectId());
        item.setUnitNumber(dto.unitNumber());
        item.setTitle(dto.title().trim());
        item.setDescription(dto.description());
        item.setTargetDate(dto.targetDate());
        item.setCompletionPercent(dto.completionPercent());
        item.setStatus(dto.completionPercent() >= 100 ? "COMPLETED" : (dto.completionPercent() > 0 ? "IN_PROGRESS" : "PLANNED"));
        return syllabusRepository.save(item);
    }

    @Transactional(readOnly = true)
    public List<Homework> listHomework(UUID schoolId, UUID classId, UUID teacherId) {
        if (classId != null) {
            return homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(schoolId, classId);
        }
        if (teacherId != null) {
            return homeworkRepository.findBySchoolIdAndTeacherIdOrderByDueDateDesc(schoolId, teacherId);
        }
        return homeworkRepository.findBySchoolIdOrderByDueDateDesc(schoolId);
    }

    @Transactional
    public Homework createHomework(UserPrincipal principal, HomeworkDto dto) {
        Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .orElseGet(() -> {
                    if (dto.teacherId() != null) {
                        return staffRepository.findById(dto.teacherId())
                                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));
                    }
                    throw new BusinessRuleException("Teacher profile required to assign homework");
                });
        UUID sessionId = schoolService.getCurrentSession(principal.getSchoolId()).getId();
        Homework hw = new Homework();
        hw.setSchoolId(principal.getSchoolId());
        hw.setSessionId(sessionId);
        hw.setClassId(dto.classId());
        hw.setSectionId(dto.sectionId());
        hw.setSubjectId(dto.subjectId());
        hw.setTeacherId(teacher.getId());
        hw.setTitle(dto.title().trim());
        hw.setDescription(dto.description().trim());
        hw.setAssignedDate(dto.assignedDate() != null ? dto.assignedDate() : LocalDate.now());
        hw.setDueDate(dto.dueDate());
        hw.setMaxScore(dto.maxScore() != null ? dto.maxScore() : BigDecimal.TEN);
        hw.setStatus("PUBLISHED");
        return homeworkRepository.save(hw);
    }

    @Transactional
    public HomeworkSubmission submitHomework(UserPrincipal principal, UUID homeworkId, String submissionText, MultipartFile file) {
        Student student = studentRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .orElseThrow(() -> new BusinessRuleException("Student profile not linked to current account"));
        homeworkRepository.findById(homeworkId)
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));

        HomeworkSubmission submission = submissionRepository.findByHomeworkIdAndStudentId(homeworkId, student.getId())
                .orElseGet(() -> {
                    HomeworkSubmission hs = new HomeworkSubmission();
                    hs.setHomeworkId(homeworkId);
                    hs.setStudentId(student.getId());
                    return hs;
                });
        submission.setSubmissionText(submissionText);
        if (file != null && !file.isEmpty()) {
            var stored = fileStorageService.store(file, "homework/" + homeworkId);
            submission.setAttachmentUrl(stored.relativePath());
        }
        submission.setSubmittedAt(Instant.now());
        submission.setStatus("SUBMITTED");
        return submissionRepository.save(submission);
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmission> listSubmissions(UUID homeworkId) {
        return submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(homeworkId);
    }

    @Transactional
    public HomeworkSubmission gradeSubmission(UserPrincipal principal, UUID submissionId, GradeSubmissionDto dto) {
        HomeworkSubmission sub = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        sub.setScore(dto.score());
        sub.setTeacherFeedback(dto.feedback());
        sub.setStatus("CHECKED");
        staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .ifPresent(t -> sub.setCheckedBy(t.getId()));
        sub.setCheckedAt(Instant.now());
        return submissionRepository.save(sub);
    }

    @Transactional(readOnly = true)
    public List<StudyMaterial> listStudyMaterials(UUID schoolId, UUID classId) {
        return classId != null
                ? studyMaterialRepository.findBySchoolIdAndClassIdOrderByCreatedAtDesc(schoolId, classId)
                : studyMaterialRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional
    public StudyMaterial uploadStudyMaterial(UserPrincipal principal, UUID classId, UUID subjectId,
                                             String title, String description, String resourceType, MultipartFile file) {
        var stored = fileStorageService.store(file, "materials/" + classId);
        StudyMaterial sm = new StudyMaterial();
        sm.setSchoolId(principal.getSchoolId());
        sm.setClassId(classId);
        sm.setSubjectId(subjectId);
        staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .ifPresent(s -> sm.setUploadedBy(s.getId()));
        sm.setTitle(title.trim());
        sm.setDescription(description);
        sm.setResourceType(resourceType == null ? "DOCUMENT" : resourceType.toUpperCase());
        sm.setFileUrl(stored.relativePath());
        return studyMaterialRepository.save(sm);
    }

    public record DepartmentDto(@NotBlank String code, @NotBlank String name, String description) {}
    public record ClassDto(@NotBlank String code, @NotBlank String name, int gradeOrder, String description) {}
    public record SectionDto(@NotNull UUID classId, @NotBlank String name, String roomNumber, int capacity, UUID classTeacherId) {}
    public record SubjectDto(UUID departmentId, @NotBlank String code, @NotBlank String name, String subjectType, BigDecimal maxMarks, BigDecimal passingMarks, String description) {}
    public record ClassSubjectDto(UUID sessionId, @NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, int periodsPerWeek) {}
    public record TimetableSlotDto(UUID sessionId, @NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, @NotBlank String dayOfWeek, int periodNumber, @NotNull LocalTime startTime, @NotNull LocalTime endTime, String roomNumber) {}
    public record SyllabusDto(@NotNull UUID classId, @NotNull UUID subjectId, int unitNumber, @NotBlank String title, String description, LocalDate targetDate, int completionPercent) {}
    public record HomeworkDto(@NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, @NotBlank String title, @NotBlank String description, LocalDate assignedDate, @NotNull LocalDate dueDate, BigDecimal maxScore) {}
    public record GradeSubmissionDto(@NotNull BigDecimal score, String feedback) {}
}
