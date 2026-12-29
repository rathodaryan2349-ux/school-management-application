package com.school.erp.academic;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import com.school.erp.common.AppConstants;
import com.school.erp.common.FileStorageService;
import com.school.erp.communication.Notification;
import com.school.erp.communication.NotificationRepository;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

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
    private final UserRepository userRepository;
    private final SchoolService schoolService;
    private final FileStorageService fileStorageService;
    private final SecurityGuard securityGuard;
    private final NotificationRepository notificationRepository;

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
                           UserRepository userRepository,
                           SchoolService schoolService,
                           FileStorageService fileStorageService,
                           SecurityGuard securityGuard,
                           NotificationRepository notificationRepository) {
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
        this.userRepository = userRepository;
        this.schoolService = schoolService;
        this.fileStorageService = fileStorageService;
        this.securityGuard = securityGuard;
        this.notificationRepository = notificationRepository;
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

    @Transactional(readOnly = true)
    public List<TimetableSlot> getTimetableForPrincipal(UserPrincipal principal, UUID classId, UUID teacherId) {
        UUID scopedClassId = enforceStudentClassScope(principal, classId);
        return getTimetable(principal.getSchoolId(), scopedClassId, securityGuard.isStudentOnly(principal) ? null : teacherId);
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

    @Transactional(readOnly = true)
    public List<SyllabusItem> listSyllabusForPrincipal(UserPrincipal principal, UUID classId) {
        UUID scopedClassId = enforceStudentClassScope(principal, classId);
        return listSyllabus(principal.getSchoolId(), scopedClassId);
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

    @Transactional(readOnly = true)
    public List<Homework> listHomeworkForPrincipal(UserPrincipal principal, UUID classId, UUID teacherId) {
        UUID scopedClassId = enforceStudentClassScope(principal, classId);
        return listHomework(principal.getSchoolId(), scopedClassId, securityGuard.isStudentOnly(principal) ? null : teacherId);
    }

    @Transactional(readOnly = true)
    public List<StudentHomeworkDto> listMyHomework(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        if (student.getCurrentClassId() == null) {
            return List.of();
        }
        List<Homework> list = homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(
                        principal.getSchoolId(), student.getCurrentClassId())
                .stream()
                .filter(h -> h.getStatus() == null || "PUBLISHED".equalsIgnoreCase(h.getStatus()))
                .toList();
        Map<UUID, HomeworkSubmission> subMap = submissionRepository.findByStudentIdOrderBySubmittedAtDesc(student.getId())
                .stream().collect(Collectors.toMap(HomeworkSubmission::getHomeworkId, s -> s, (a, b) -> a));
        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(principal.getSchoolId())
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));
        Map<UUID, String> teacherNames = buildTeacherNameMap(principal.getSchoolId());
        LocalDate today = LocalDate.now();
        return list.stream().map(hw -> {
            HomeworkSubmission sub = subMap.get(hw.getId());
            boolean overdue = sub == null && hw.getDueDate() != null && today.isAfter(hw.getDueDate());
            boolean canSubmit = sub == null
                    || (sub.isResubmissionAllowed())
                    || (!"CHECKED".equalsIgnoreCase(sub.getStatus()) && (hw.getDueDate() == null || !today.isAfter(hw.getDueDate())));
            String computedStatus = sub != null ? sub.getStatus() : (overdue ? "OVERDUE" : "PENDING");
            return new StudentHomeworkDto(
                    hw.getId(), hw.getClassId(), hw.getSubjectId(),
                    subjectNames.getOrDefault(hw.getSubjectId(), "Subject"),
                    hw.getTeacherId(),
                    teacherNames.getOrDefault(hw.getTeacherId(), "Subject Educator"),
                    hw.getTitle(), hw.getDescription(), hw.getAssignedDate(), hw.getDueDate(),
                    hw.getMaxScore(), hw.getAttachmentUrl(), computedStatus, overdue, canSubmit, sub
            );
        }).toList();
    }

    @Transactional
    public Homework createHomework(UserPrincipal principal, HomeworkDto dto) {
        if (securityGuard.isTeacherOnly(principal)
                && !securityGuard.canAccessSubjectForClass(principal, dto.classId(), dto.subjectId())) {
            throw new UnauthorizedAccessException("Not authorized to assign homework for this class or subject");
        }
        Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .orElseGet(() -> {
                    if (dto.teacherId() != null) {
                        return staffRepository.findById(dto.teacherId())
                                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));
                    }
                    throw new BusinessRuleException("Teacher profile required to assign homework");
                });
        LocalDate assigned = dto.assignedDate() != null ? dto.assignedDate() : LocalDate.now();
        if (dto.dueDate().isBefore(assigned)) {
            throw new BusinessRuleException("Submission deadline cannot be before issue date");
        }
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
        hw.setAssignedDate(assigned);
        hw.setDueDate(dto.dueDate());
        hw.setMaxScore(dto.maxScore() != null ? dto.maxScore() : BigDecimal.TEN);
        String reqStatus = dto.status() != null && !dto.status().isBlank() ? dto.status().trim().toUpperCase() : "PUBLISHED";
        hw.setStatus(Set.of("DRAFT", "PUBLISHED", "ARCHIVED").contains(reqStatus) ? reqStatus : "PUBLISHED");
        Homework saved = homeworkRepository.save(hw);
        if ("PUBLISHED".equals(saved.getStatus())) {
            notifyClassStudentsOfHomework(saved);
        }
        return saved;
    }

    @Transactional
    public Homework createHomeworkWithAttachment(UserPrincipal principal, HomeworkDto dto, MultipartFile file) {
        Homework saved = createHomework(principal, dto);
        if (file != null && !file.isEmpty()) {
            if (file.getSize() > 10L * 1024 * 1024) {
                throw new BusinessRuleException("Homework attachment exceeds 10MB limit");
            }
            var stored = fileStorageService.store(file, "homework/brief/" + saved.getClassId());
            saved.setAttachmentUrl(stored.relativePath());
            saved = homeworkRepository.save(saved);
        }
        return saved;
    }

    @Transactional
    public Homework updateHomework(UserPrincipal principal, UUID homeworkId, HomeworkDto dto, MultipartFile file) {
        Homework hw = homeworkRepository.findById(homeworkId)
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (securityGuard.isTeacherOnly(principal)
                && (!securityGuard.canAccessClass(principal, hw.getClassId())
                    || !securityGuard.canAccessSubjectForClass(principal, dto.classId(), dto.subjectId()))) {
            throw new UnauthorizedAccessException("Not authorized to edit this homework assignment");
        }
        LocalDate effectiveAssigned = dto.assignedDate() != null ? dto.assignedDate() : hw.getAssignedDate();
        if (effectiveAssigned != null && dto.dueDate().isBefore(effectiveAssigned)) {
            throw new BusinessRuleException("Submission deadline cannot be before issue date");
        }
        String previousStatus = hw.getStatus();
        hw.setClassId(dto.classId());
        hw.setSectionId(dto.sectionId());
        hw.setSubjectId(dto.subjectId());
        hw.setTitle(dto.title().trim());
        hw.setDescription(dto.description().trim());
        if (dto.assignedDate() != null) hw.setAssignedDate(dto.assignedDate());
        hw.setDueDate(dto.dueDate());
        if (dto.maxScore() != null) hw.setMaxScore(dto.maxScore());
        if (dto.status() != null && !dto.status().isBlank()) {
            String nextStatus = dto.status().trim().toUpperCase();
            if (Set.of("DRAFT", "PUBLISHED", "ARCHIVED").contains(nextStatus)) {
                hw.setStatus(nextStatus);
            }
        }
        if (file != null && !file.isEmpty()) {
            if (file.getSize() > 10L * 1024 * 1024) {
                throw new BusinessRuleException("Homework attachment exceeds 10MB limit");
            }
            var stored = fileStorageService.store(file, "homework/brief/" + hw.getClassId());
            hw.setAttachmentUrl(stored.relativePath());
        }
        Homework saved = homeworkRepository.save(hw);
        if (!"PUBLISHED".equals(previousStatus) && "PUBLISHED".equals(saved.getStatus())) {
            notifyClassStudentsOfHomework(saved);
        }
        return saved;
    }

    @Transactional
    public Homework updateHomeworkStatus(UserPrincipal principal, UUID homeworkId, String status) {
        Homework hw = homeworkRepository.findById(homeworkId)
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (securityGuard.isTeacherOnly(principal) && !securityGuard.canAccessClass(principal, hw.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized to change homework status");
        }
        String nextStatus = status == null ? "PUBLISHED" : status.trim().toUpperCase();
        if (!Set.of("DRAFT", "PUBLISHED", "ARCHIVED").contains(nextStatus)) {
            throw new BusinessRuleException("Invalid homework status: " + nextStatus);
        }
        String previous = hw.getStatus();
        hw.setStatus(nextStatus);
        Homework saved = homeworkRepository.save(hw);
        if (!"PUBLISHED".equals(previous) && "PUBLISHED".equals(nextStatus)) {
            notifyClassStudentsOfHomework(saved);
        }
        return saved;
    }

    private void notifyClassStudentsOfHomework(Homework hw) {
        List<Student> students = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(
                hw.getSchoolId(), hw.getClassId());
        List<Notification> notifications = new java.util.ArrayList<>();
        for (Student st : students) {
            if (st.getUserId() != null) {
                Notification n = new Notification();
                n.setSchoolId(hw.getSchoolId());
                n.setUserId(st.getUserId());
                n.setChannel("IN_APP");
                n.setTitle("New Assignment: " + hw.getTitle());
                n.setMessage("Due on " + hw.getDueDate() + ". Open Homework & Assignments to view details.");
                n.setLinkUrl("/student/homework");
                notifications.add(n);
            }
        }
        if (!notifications.isEmpty()) {
            notificationRepository.saveAll(notifications);
        }
    }

    @Transactional
    public HomeworkSubmission submitHomework(UserPrincipal principal, UUID homeworkId, String submissionText, MultipartFile file) {
        Student student = studentRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .orElseThrow(() -> new BusinessRuleException("Student profile not linked to current account"));
        Homework hw = homeworkRepository.findById(homeworkId)
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (student.getCurrentClassId() == null || !hw.getClassId().equals(student.getCurrentClassId())) {
            throw new UnauthorizedAccessException("Cannot submit homework belonging to another class");
        }
        boolean hasText = submissionText != null && !submissionText.isBlank();
        boolean hasFile = file != null && !file.isEmpty();
        if (!hasText && !hasFile) {
            throw new BusinessRuleException("Please provide submission notes or attach an assignment file");
        }
        if (hasFile && file.getSize() > 10L * 1024 * 1024) {
            throw new BusinessRuleException("Assignment file exceeds the 10MB maximum limit");
        }

        HomeworkSubmission existing = submissionRepository.findByHomeworkIdAndStudentId(homeworkId, student.getId()).orElse(null);
        if (existing != null) {
            if ("CHECKED".equalsIgnoreCase(existing.getStatus()) && !existing.isResubmissionAllowed()) {
                throw new BusinessRuleException("Graded submission cannot be edited unless teacher grants resubmission");
            }
            if (hw.getDueDate() != null && LocalDate.now().isAfter(hw.getDueDate()) && !existing.isResubmissionAllowed()) {
                throw new BusinessRuleException("Deadline has passed; editing is closed");
            }
        }

        HomeworkSubmission submission = existing != null ? existing : new HomeworkSubmission();
        submission.setHomeworkId(homeworkId);
        submission.setStudentId(student.getId());
        submission.setSubmissionText(submissionText != null ? submissionText.trim() : null);
        if (hasFile) {
            var stored = fileStorageService.store(file, "homework/" + homeworkId);
            submission.setAttachmentUrl(stored.relativePath());
        }
        submission.setSubmittedAt(Instant.now());
        submission.setResubmissionAllowed(false);
        submission.setStatus("SUBMITTED");
        return submissionRepository.save(submission);
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmission> listSubmissions(UUID homeworkId) {
        return submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(homeworkId);
    }

    @Transactional(readOnly = true)
    public List<HomeworkSubmission> listSubmissions(UserPrincipal principal, UUID homeworkId) {
        Homework hw = homeworkRepository.findById(homeworkId)
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (securityGuard.isTeacherOnly(principal) && !securityGuard.canAccessClass(principal, hw.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized to view submissions for this class");
        }
        return submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(homeworkId);
    }

    @Transactional
    public HomeworkSubmission gradeSubmission(UserPrincipal principal, UUID submissionId, GradeSubmissionDto dto) {
        HomeworkSubmission sub = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        Homework hw = homeworkRepository.findById(sub.getHomeworkId())
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (securityGuard.isTeacherOnly(principal) && !securityGuard.canAccessClass(principal, hw.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized to evaluate submissions for this class");
        }
        if (dto.score() != null && hw.getMaxScore() != null && dto.score().compareTo(hw.getMaxScore()) > 0) {
            throw new BusinessRuleException("Score cannot exceed maximum marks (" + hw.getMaxScore() + ")");
        }
        if (dto.score() != null && dto.score().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessRuleException("Score cannot be negative");
        }
        sub.setScore(dto.score());
        sub.setTeacherFeedback(dto.feedback());
        if (dto.resubmissionAllowed() != null) {
            sub.setResubmissionAllowed(dto.resubmissionAllowed());
        }
        sub.setStatus(Boolean.TRUE.equals(dto.resubmissionAllowed()) ? "RESUBMIT_REQUESTED" : "CHECKED");
        staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .ifPresent(t -> sub.setCheckedBy(t.getId()));
        sub.setCheckedAt(Instant.now());
        HomeworkSubmission saved = submissionRepository.save(sub);

        studentRepository.findById(sub.getStudentId()).ifPresent(st -> {
            if (st.getUserId() != null) {
                Notification n = new Notification();
                n.setSchoolId(hw.getSchoolId());
                n.setUserId(st.getUserId());
                n.setChannel("IN_APP");
                n.setTitle("Assignment Evaluated: " + hw.getTitle());
                n.setMessage(Boolean.TRUE.equals(dto.resubmissionAllowed())
                        ? "Teacher requested resubmission. Review feedback in Homework."
                        : "Scored " + sub.getScore() + "/" + hw.getMaxScore() + ".");
                n.setLinkUrl("/student/homework");
                notificationRepository.save(n);
            }
        });
        return saved;
    }

    @Transactional(readOnly = true)
    public List<StudyMaterial> listStudyMaterials(UUID schoolId, UUID classId) {
        return classId != null
                ? studyMaterialRepository.findBySchoolIdAndClassIdOrderByCreatedAtDesc(schoolId, classId)
                : studyMaterialRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional(readOnly = true)
    public List<StudyMaterial> listStudyMaterialsForPrincipal(UserPrincipal principal, UUID classId) {
        UUID scopedClassId = enforceStudentClassScope(principal, classId);
        List<StudyMaterial> list = listStudyMaterials(principal.getSchoolId(), scopedClassId);
        if (securityGuard.isStudentOnly(principal)) {
            return list.stream()
                    .filter(m -> m.getStatus() == null || "PUBLISHED".equalsIgnoreCase(m.getStatus()))
                    .toList();
        }
        if (securityGuard.isTeacherOnly(principal)) {
            java.util.Set<UUID> allowed = java.util.Set.copyOf(securityGuard.getTeacherAssignedClassIds(principal));
            return list.stream().filter(m -> allowed.contains(m.getClassId())).toList();
        }
        return list;
    }

    @Transactional(readOnly = true)
    public MaterialDownload loadStudyMaterialDownload(UserPrincipal principal, UUID materialId) {
        StudyMaterial sm = studyMaterialRepository.findById(materialId)
                .filter(m -> m.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Study material not found"));
        if (!securityGuard.canAccessClass(principal, sm.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized to access study material for this class");
        }
        if (sm.getFileUrl() != null && sm.getFileUrl().startsWith("seed/")) {
            byte[] pdf = buildGeneratedStudyNotePdf(principal.getSchoolId(), sm);
            String cleanName = sm.getTitle().replaceAll("[^a-zA-Z0-9_-]+", "_").toLowerCase() + ".pdf";
            return new MaterialDownload(new ByteArrayResource(pdf), cleanName, "application/pdf");
        }
        Resource res = fileStorageService.loadAsResource(sm.getFileUrl());
        return new MaterialDownload(res, res.getFilename() != null ? res.getFilename() : "material", "application/octet-stream");
    }

    @Transactional(readOnly = true)
    public Resource loadHomeworkAttachment(UserPrincipal principal, UUID homeworkId) {
        Homework hw = homeworkRepository.findById(homeworkId)
                .filter(h -> h.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Homework not found"));
        if (!securityGuard.canAccessClass(principal, hw.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized");
        }
        if (hw.getAttachmentUrl() == null || hw.getAttachmentUrl().isBlank()) {
            throw new ResourceNotFoundException("No attachment for this assignment");
        }
        return fileStorageService.loadAsResource(hw.getAttachmentUrl());
    }

    @Transactional(readOnly = true)
    public Resource loadSubmissionAttachment(UserPrincipal principal, UUID submissionId) {
        HomeworkSubmission sub = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        if (!securityGuard.canAccessStudent(principal, sub.getStudentId())) {
            throw new UnauthorizedAccessException("Not authorized to access this submission");
        }
        if (sub.getAttachmentUrl() == null || sub.getAttachmentUrl().isBlank()) {
            throw new ResourceNotFoundException("No uploaded file for this submission");
        }
        return fileStorageService.loadAsResource(sub.getAttachmentUrl());
    }

    private UUID enforceStudentClassScope(UserPrincipal principal, UUID requestedClassId) {
        if (!securityGuard.isStudentOnly(principal)) {
            return requestedClassId;
        }
        Student student = securityGuard.requireStudentByPrincipal(principal);
        if (requestedClassId != null && !requestedClassId.equals(student.getCurrentClassId())) {
            throw new UnauthorizedAccessException("Students may only access records assigned to their own class");
        }
        return student.getCurrentClassId();
    }

    private Map<UUID, String> buildTeacherNameMap(UUID schoolId) {
        List<Staff> staff = staffRepository.findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId);
        List<UUID> userIds = staff.stream().map(Staff::getUserId).filter(u -> u != null).toList();
        Map<UUID, String> users = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
        return staff.stream().collect(Collectors.toMap(
                Staff::getId,
                s -> s.getUserId() != null ? users.getOrDefault(s.getUserId(), s.getEmployeeCode()) : s.getEmployeeCode()
        ));
    }

    private byte[] buildGeneratedStudyNotePdf(UUID schoolId, StudyMaterial sm) {
        School school = schoolService.getSchoolProfile(schoolId);
        String subjectName = subjectRepository.findById(sm.getSubjectId()).map(Subject::getName).orElse("Subject");
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(16, 39, 68));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, new Color(30, 94, 255));
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK);
            doc.add(new Paragraph(school.getName() + " — Digital Study Pack", titleFont));
            doc.add(new Paragraph(subjectName + (sm.getChapterName() != null ? "  |  " + sm.getChapterName() : ""), subFont));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph(sm.getTitle(), titleFont));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph(sm.getDescription() != null ? sm.getDescription() : "", bodyFont));
            if (sm.getVideoUrl() != null && !sm.getVideoUrl().isBlank()) {
                doc.add(new Paragraph(" "));
                doc.add(new Paragraph("Recorded Lecture Link: " + sm.getVideoUrl(), bodyFont));
            }
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to build study material PDF", e);
        }
    }

    @Transactional
    public StudyMaterial uploadStudyMaterial(UserPrincipal principal, UUID classId, UUID subjectId,
                                             String title, String description, String resourceType, MultipartFile file) {
        return uploadStudyMaterial(principal, classId, subjectId, title, description, resourceType, null, null, file);
    }

    @Transactional
    public StudyMaterial uploadStudyMaterial(UserPrincipal principal, UUID classId, UUID subjectId,
                                             String title, String description, String resourceType,
                                             String chapterName, String videoUrl, MultipartFile file) {
        if (securityGuard.isTeacherOnly(principal)
                && !securityGuard.canAccessSubjectForClass(principal, classId, subjectId)) {
            throw new UnauthorizedAccessException("Not authorized to upload study material for this class or subject");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please attach a study material document");
        }
        if (file.getSize() > 10L * 1024 * 1024) {
            throw new BusinessRuleException("Study material file exceeds the 10MB maximum limit");
        }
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
        sm.setChapterName(chapterName != null && !chapterName.isBlank() ? chapterName.trim() : null);
        sm.setVideoUrl(videoUrl != null && !videoUrl.isBlank() ? videoUrl.trim() : null);
        sm.setFileUrl(stored.relativePath());
        sm.setStatus("PUBLISHED");
        return studyMaterialRepository.save(sm);
    }

    @Transactional
    public StudyMaterial updateStudyMaterial(UserPrincipal principal, UUID materialId, StudyMaterialUpdateDto dto) {
        StudyMaterial sm = studyMaterialRepository.findById(materialId)
                .filter(m -> m.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Study material not found"));
        if (securityGuard.isTeacherOnly(principal) && !securityGuard.canAccessClass(principal, sm.getClassId())) {
            throw new UnauthorizedAccessException("Not authorized to edit study material for this class");
        }
        if (dto.title() != null && !dto.title().isBlank()) sm.setTitle(dto.title().trim());
        if (dto.description() != null) sm.setDescription(dto.description());
        if (dto.chapterName() != null) sm.setChapterName(dto.chapterName());
        if (dto.videoUrl() != null) sm.setVideoUrl(dto.videoUrl());
        if (dto.resourceType() != null && !dto.resourceType().isBlank()) sm.setResourceType(dto.resourceType().trim().toUpperCase());
        if (dto.status() != null && !dto.status().isBlank()) {
            String next = dto.status().trim().toUpperCase();
            if (java.util.Set.of("PUBLISHED", "ARCHIVED", "DRAFT").contains(next)) {
                sm.setStatus(next);
            }
        }
        return studyMaterialRepository.save(sm);
    }

    public record DepartmentDto(@NotBlank String code, @NotBlank String name, String description) {}
    public record ClassDto(@NotBlank String code, @NotBlank String name, int gradeOrder, String description) {}
    public record SectionDto(@NotNull UUID classId, @NotBlank String name, String roomNumber, int capacity, UUID classTeacherId) {}
    public record SubjectDto(UUID departmentId, @NotBlank String code, @NotBlank String name, String subjectType, BigDecimal maxMarks, BigDecimal passingMarks, String description) {}
    public record ClassSubjectDto(UUID sessionId, @NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, int periodsPerWeek) {}
    public record TimetableSlotDto(UUID sessionId, @NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, @NotBlank String dayOfWeek, int periodNumber, @NotNull LocalTime startTime, @NotNull LocalTime endTime, String roomNumber) {}
    public record SyllabusDto(@NotNull UUID classId, @NotNull UUID subjectId, int unitNumber, @NotBlank String title, String description, LocalDate targetDate, int completionPercent) {}
    public record HomeworkDto(@NotNull UUID classId, UUID sectionId, @NotNull UUID subjectId, UUID teacherId, @NotBlank String title, @NotBlank String description, LocalDate assignedDate, @NotNull LocalDate dueDate, BigDecimal maxScore, String status) {
        public HomeworkDto(UUID classId, UUID sectionId, UUID subjectId, UUID teacherId, String title, String description, LocalDate assignedDate, LocalDate dueDate, BigDecimal maxScore) {
            this(classId, sectionId, subjectId, teacherId, title, description, assignedDate, dueDate, maxScore, "PUBLISHED");
        }
    }
    public record StudyMaterialUpdateDto(String title, String description, String chapterName, String videoUrl, String resourceType, String status) {}
    public record GradeSubmissionDto(@NotNull BigDecimal score, String feedback, Boolean resubmissionAllowed) {}
    public record StudentHomeworkDto(
            UUID id, UUID classId, UUID subjectId, String subjectName, UUID teacherId, String teacherName,
            String title, String description, LocalDate assignedDate, LocalDate dueDate,
            BigDecimal maxScore, String attachmentUrl, String status, boolean overdue,
            boolean canSubmit, HomeworkSubmission submission
    ) {}
    public record MaterialDownload(Resource resource, String filename, String contentType) {}
}
