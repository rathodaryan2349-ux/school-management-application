package com.school.erp.teacherportal;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.school.erp.academic.*;
import com.school.erp.attendance.AttendanceRecord;
import com.school.erp.attendance.AttendanceRecordRepository;
import com.school.erp.common.FileStorageService;
import com.school.erp.communication.*;
import com.school.erp.events.SchoolEvent;
import com.school.erp.events.SchoolEventRepository;
import com.school.erp.examination.*;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.*;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TeacherPortalService {

    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final SchoolClassRepository classRepository;
    private final SectionRepository sectionRepository;
    private final SubjectRepository subjectRepository;
    private final ClassSubjectRepository classSubjectRepository;
    private final TimetableSlotRepository timetableSlotRepository;
    private final StudentRepository studentRepository;
    private final StudentGuardianRepository studentGuardianRepository;
    private final GuardianRepository guardianRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final HomeworkRepository homeworkRepository;
    private final HomeworkSubmissionRepository submissionRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final ExaminationRepository examinationRepository;
    private final ExamScheduleRepository examScheduleRepository;
    private final ExamMarkRepository examMarkRepository;
    private final GradeScaleRepository gradeScaleRepository;
    private final AnnouncementRepository announcementRepository;
    private final MessageRepository messageRepository;
    private final NotificationRepository notificationRepository;
    private final SchoolEventRepository schoolEventRepository;
    private final LessonPlanRepository lessonPlanRepository;
    private final SchoolService schoolService;
    private final FileStorageService fileStorageService;
    private final SecurityGuard securityGuard;

    public TeacherPortalService(StaffRepository staffRepository,
                                UserRepository userRepository,
                                DepartmentRepository departmentRepository,
                                SchoolClassRepository classRepository,
                                SectionRepository sectionRepository,
                                SubjectRepository subjectRepository,
                                ClassSubjectRepository classSubjectRepository,
                                TimetableSlotRepository timetableSlotRepository,
                                StudentRepository studentRepository,
                                StudentGuardianRepository studentGuardianRepository,
                                GuardianRepository guardianRepository,
                                AttendanceRecordRepository attendanceRepository,
                                HomeworkRepository homeworkRepository,
                                HomeworkSubmissionRepository submissionRepository,
                                StudyMaterialRepository studyMaterialRepository,
                                ExaminationRepository examinationRepository,
                                ExamScheduleRepository examScheduleRepository,
                                ExamMarkRepository examMarkRepository,
                                GradeScaleRepository gradeScaleRepository,
                                AnnouncementRepository announcementRepository,
                                MessageRepository messageRepository,
                                NotificationRepository notificationRepository,
                                SchoolEventRepository schoolEventRepository,
                                LessonPlanRepository lessonPlanRepository,
                                SchoolService schoolService,
                                FileStorageService fileStorageService,
                                SecurityGuard securityGuard) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.classRepository = classRepository;
        this.sectionRepository = sectionRepository;
        this.subjectRepository = subjectRepository;
        this.classSubjectRepository = classSubjectRepository;
        this.timetableSlotRepository = timetableSlotRepository;
        this.studentRepository = studentRepository;
        this.studentGuardianRepository = studentGuardianRepository;
        this.guardianRepository = guardianRepository;
        this.attendanceRepository = attendanceRepository;
        this.homeworkRepository = homeworkRepository;
        this.submissionRepository = submissionRepository;
        this.studyMaterialRepository = studyMaterialRepository;
        this.examinationRepository = examinationRepository;
        this.examScheduleRepository = examScheduleRepository;
        this.examMarkRepository = examMarkRepository;
        this.gradeScaleRepository = gradeScaleRepository;
        this.announcementRepository = announcementRepository;
        this.messageRepository = messageRepository;
        this.notificationRepository = notificationRepository;
        this.schoolEventRepository = schoolEventRepository;
        this.lessonPlanRepository = lessonPlanRepository;
        this.schoolService = schoolService;
        this.fileStorageService = fileStorageService;
        this.securityGuard = securityGuard;
    }

    @Transactional(readOnly = true)
    public TeacherDashboardDto getDashboard(UserPrincipal principal) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        User user = userRepository.findById(principal.getUserId()).orElse(null);
        UUID schoolId = principal.getSchoolId();
        LocalDate today = LocalDate.now();
        String todayDay = today.getDayOfWeek().name().substring(0, 3);

        Map<UUID, SchoolClass> classMap = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, c -> c));
        Map<UUID, Section> sectionMap = sectionRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Section::getId, s -> s));
        Map<UUID, Subject> subjectMap = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, s -> s));

        List<ClassSubject> allocations = classSubjectRepository.findBySchoolIdAndTeacherId(schoolId, staff.getId());
        List<UUID> classIds = allocations.stream().map(ClassSubject::getClassId).distinct().toList();
        List<String> assignedClasses = classIds.stream()
                .map(classMap::get).filter(Objects::nonNull).map(SchoolClass::getName).toList();
        List<String> assignedSubjects = allocations.stream()
                .map(ClassSubject::getSubjectId).distinct()
                .map(subjectMap::get).filter(Objects::nonNull).map(Subject::getName).toList();

        String departmentName = staff.getDepartmentId() != null
                ? departmentRepository.findById(staff.getDepartmentId()).map(Department::getName).orElse("Academics")
                : "Academics";

        int totalStudents = 0;
        int pendingAttendanceClasses = 0;
        for (UUID cid : classIds) {
            totalStudents += studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(schoolId, cid).size();
            if (attendanceRepository.findBySchoolIdAndClassIdAndAttendanceDateOrderByStudentIdAsc(schoolId, cid, today).isEmpty()) {
                pendingAttendanceClasses++;
            }
        }

        List<TimetableSlot> slots = timetableSlotRepository.findBySchoolIdAndTeacherIdOrderByDayOfWeekAscPeriodNumberAsc(schoolId, staff.getId());
        List<TeacherTimetableView> weeklySchedule = slots.stream()
                .map(sl -> new TeacherTimetableView(
                        sl.getId(),
                        sl.getClassId(),
                        classMap.containsKey(sl.getClassId()) ? classMap.get(sl.getClassId()).getName() : "Class",
                        sl.getSectionId() != null && sectionMap.containsKey(sl.getSectionId()) ? sectionMap.get(sl.getSectionId()).getName() : "-",
                        sl.getSubjectId(),
                        subjectMap.containsKey(sl.getSubjectId()) ? subjectMap.get(sl.getSubjectId()).getName() : "Subject",
                        sl.getDayOfWeek(),
                        sl.getPeriodNumber(),
                        sl.getStartTime(),
                        sl.getEndTime(),
                        sl.getRoomNumber()
                ))
                .sorted(Comparator.comparingInt((TeacherTimetableView s) -> dayOrder(s.dayOfWeek()))
                        .thenComparingInt(TeacherTimetableView::periodNumber))
                .toList();

        List<TeacherTimetableView> todayTimetable = weeklySchedule.stream()
                .filter(s -> s.dayOfWeek().equalsIgnoreCase(todayDay))
                .toList();

        List<TeacherEvaluationItemDto> evalQueue = buildEvaluationQueue(principal, staff, null, null, "SUBMITTED");

        List<Examination> upcomingExams = examinationRepository.findBySchoolIdOrderByStartDateDesc(schoolId).stream()
                .filter(e -> e.getEndDate() == null || !e.getEndDate().isBefore(today.minusDays(1)))
                .toList();

        List<Announcement> announcements = announcementRepository.findBySchoolIdAndActiveTrueOrderByPublishedAtDesc(schoolId)
                .stream()
                .filter(a -> "ALL".equalsIgnoreCase(a.getAudienceRole())
                        || "TEACHER".equalsIgnoreCase(a.getAudienceRole())
                        || (a.getTargetClassId() != null && classIds.contains(a.getTargetClassId())))
                .limit(5)
                .toList();

        List<Message> messages = messageRepository.findInboxAndSent(principal.getUserId());
        Set<UUID> senderIds = messages.stream().map(Message::getSenderId).collect(Collectors.toSet());
        Map<UUID, String> userNames = senderIds.isEmpty() ? Map.of() :
                userRepository.findAllById(senderIds).stream().collect(Collectors.toMap(User::getId, User::getFullName));
        List<TeacherMessagePreview> recentMessages = messages.stream().limit(5)
                .map(m -> new TeacherMessagePreview(
                        m.getId(), m.getSenderId(), userNames.getOrDefault(m.getSenderId(), "School User"),
                        m.getSubject(), m.getBody(), m.isRead(), m.getCreatedAt()
                )).toList();

        Instant nowInstant = Instant.now();
        List<SchoolEvent> upcomingEvents = schoolEventRepository.findBySchoolIdOrderByStartDatetimeAsc(schoolId).stream()
                .filter(ev -> ev.getStartDatetime() != null && !ev.getStartDatetime().isBefore(nowInstant.minusSeconds(86400)))
                .limit(5)
                .toList();

        long unreadNotifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(principal.getUserId())
                .stream().filter(n -> !n.isRead()).count();

        return new TeacherDashboardDto(
                staff.getId(),
                staff.getEmployeeCode(),
                user != null ? user.getFullName() : principal.getFullName(),
                staff.getDesignation(),
                departmentName,
                resolvePhotoUrl(staff),
                assignedSubjects,
                assignedClasses,
                today,
                totalStudents,
                todayTimetable.size(),
                evalQueue.size(),
                pendingAttendanceClasses,
                upcomingExams.size(),
                unreadNotifications,
                todayTimetable,
                weeklySchedule,
                evalQueue.stream().limit(5).toList(),
                upcomingExams.stream().limit(4).toList(),
                announcements,
                recentMessages,
                upcomingEvents
        );
    }

    @Transactional(readOnly = true)
    public TeacherProfileResponseDto getProfile(UserPrincipal principal) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        User user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        UUID schoolId = principal.getSchoolId();

        String departmentName = staff.getDepartmentId() != null
                ? departmentRepository.findById(staff.getDepartmentId()).map(Department::getName).orElse("Academics")
                : "Academics";

        Map<UUID, SchoolClass> classMap = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, c -> c));
        Map<UUID, Subject> subjectMap = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, s -> s));

        List<ClassSubject> allocations = classSubjectRepository.findBySchoolIdAndTeacherId(schoolId, staff.getId());
        List<String> assignedClasses = allocations.stream().map(ClassSubject::getClassId).distinct()
                .map(classMap::get).filter(Objects::nonNull).map(SchoolClass::getName).toList();
        List<String> assignedSubjects = allocations.stream().map(ClassSubject::getSubjectId).distinct()
                .map(subjectMap::get).filter(Objects::nonNull).map(Subject::getName).toList();

        return new TeacherProfileResponseDto(
                staff.getId(),
                staff.getEmployeeCode(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                staff.getDesignation(),
                departmentName,
                staff.getQualification(),
                staff.getExperienceYears(),
                staff.getEmploymentType(),
                staff.getJoiningDate(),
                staff.getAddress(),
                staff.getEmergencyContact(),
                staff.getBio(),
                staff.getSubjectsSummary(),
                resolvePhotoUrl(staff),
                assignedSubjects,
                assignedClasses
        );
    }

    @Transactional
    public TeacherProfileResponseDto updatePermittedProfile(UserPrincipal principal, UpdateTeacherProfileDto dto) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        User user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        if (dto.phone() != null) user.setPhone(dto.phone().trim());
        userRepository.save(user);

        if (dto.address() != null) staff.setAddress(dto.address().trim());
        if (dto.emergencyContact() != null) staff.setEmergencyContact(dto.emergencyContact().trim());
        if (dto.bio() != null) staff.setBio(dto.bio().trim());
        staffRepository.save(staff);
        return getProfile(principal);
    }

    @Transactional
    public TeacherProfileResponseDto uploadPhoto(UserPrincipal principal, MultipartFile file) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please choose a valid image file");
        }
        String ct = file.getContentType();
        if (ct == null || !ct.startsWith("image/")) {
            throw new BusinessRuleException("Profile photo must be PNG, JPEG or WebP image");
        }
        var stored = fileStorageService.store(file, "teacher-photos/" + staff.getId());
        staff.setPhotoUrl(stored.relativePath());
        staffRepository.save(staff);
        return getProfile(principal);
    }

    @Transactional(readOnly = true)
    public PhotoDownload loadPhoto(UserPrincipal principal, UUID staffId) {
        Staff staff = staffRepository.findById(staffId)
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()) && s.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        if (staff.getPhotoUrl() == null || staff.getPhotoUrl().isBlank()) {
            throw new ResourceNotFoundException("No profile photo uploaded");
        }
        Resource res = fileStorageService.loadAsResource(staff.getPhotoUrl());
        String name = res.getFilename() != null ? res.getFilename().toLowerCase() : "";
        String mime = name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg";
        return new PhotoDownload(res, mime);
    }

    @Transactional(readOnly = true)
    public List<TeacherClassAssignmentDto> listAssignedClasses(UserPrincipal principal) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        UUID schoolId = principal.getSchoolId();

        Map<UUID, SchoolClass> classMap = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, c -> c));
        List<Section> allSections = sectionRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId);
        Map<UUID, Section> sectionMap = allSections.stream().collect(Collectors.toMap(Section::getId, s -> s));
        Map<UUID, Subject> subjectMap = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, s -> s));
        Map<UUID, String> teacherNames = buildTeacherNameMap(schoolId);

        List<ClassSubject> allocations = classSubjectRepository.findBySchoolIdAndTeacherId(schoolId, staff.getId());
        return allocations.stream().map(cs -> {
            SchoolClass sc = classMap.get(cs.getClassId());
            Section sec = cs.getSectionId() != null ? sectionMap.get(cs.getSectionId())
                    : allSections.stream().filter(s -> s.getClassId().equals(cs.getClassId())).findFirst().orElse(null);
            Subject sub = subjectMap.get(cs.getSubjectId());
            int studentCount = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(
                    schoolId, cs.getClassId()).size();
            String classTeacherName = sec != null && sec.getClassTeacherId() != null
                    ? teacherNames.getOrDefault(sec.getClassTeacherId(), "Assigned Faculty")
                    : teacherNames.getOrDefault(staff.getId(), principal.getFullName());
            return new TeacherClassAssignmentDto(
                    cs.getId(),
                    cs.getClassId(),
                    sc != null ? sc.getCode() : "-",
                    sc != null ? sc.getName() : "Class",
                    sec != null ? sec.getId() : null,
                    sec != null ? sec.getName() : "Section A",
                    sec != null ? sec.getRoomNumber() : "-",
                    cs.getSubjectId(),
                    sub != null ? sub.getCode() : "-",
                    sub != null ? sub.getName() : "Subject",
                    cs.getPeriodsPerWeek(),
                    studentCount,
                    classTeacherName
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<TeacherStudentSummaryDto> listAssignedStudents(UserPrincipal principal, UUID classId, String search) {
        List<UUID> assignedClassIds = securityGuard.getTeacherAssignedClassIds(principal);
        if (assignedClassIds.isEmpty()) {
            return List.of();
        }
        if (classId != null && !assignedClassIds.contains(classId)) {
            throw new UnauthorizedAccessException("Not authorized to view students from an unassigned class");
        }
        UUID schoolId = principal.getSchoolId();
        List<UUID> targetClasses = classId != null ? List.of(classId) : assignedClassIds;

        Map<UUID, String> classNames = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, SchoolClass::getName));
        Map<UUID, String> sectionNames = sectionRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Section::getId, Section::getName));

        List<Student> students = targetClasses.stream()
                .flatMap(cid -> studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(schoolId, cid).stream())
                .filter(s -> search == null || search.isBlank()
                        || s.getFullName().toLowerCase().contains(search.trim().toLowerCase())
                        || s.getAdmissionNumber().toLowerCase().contains(search.trim().toLowerCase())
                        || (s.getRollNumber() != null && s.getRollNumber().toLowerCase().contains(search.trim().toLowerCase())))
                .toList();

        List<Examination> exams = examinationRepository.findBySchoolIdOrderByStartDateDesc(schoolId);
        Examination latestExam = exams.isEmpty() ? null : exams.get(0);
        Map<UUID, List<ExamMark>> latestMarksByStudent = latestExam == null ? Map.of() :
                examMarkRepository.findByExaminationId(latestExam.getId()).stream()
                        .collect(Collectors.groupingBy(ExamMark::getStudentId));

        return students.stream().map(s -> {
            List<AttendanceRecord> recs = attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(s.getId());
            long total = recs.size();
            long present = recs.stream().filter(r -> "PRESENT".equalsIgnoreCase(r.getStatus()) || "LATE".equalsIgnoreCase(r.getStatus())).count();
            double attPct = total == 0 ? 100.0 : Math.round((present * 1000.0) / total) / 10.0;

            List<ExamMark> stMarks = latestMarksByStudent.getOrDefault(s.getId(), List.of());
            double perfPct = 0.0;
            if (!stMarks.isEmpty()) {
                BigDecimal got = stMarks.stream().map(ExamMark::getTotalMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal max = stMarks.stream().map(ExamMark::getMaxMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                if (max.compareTo(BigDecimal.ZERO) > 0) {
                    perfPct = got.multiply(BigDecimal.valueOf(100)).divide(max, 1, RoundingMode.HALF_UP).doubleValue();
                }
            }

            String guardianName = "";
            String guardianPhone = "";
            List<StudentGuardian> links = studentGuardianRepository.findByStudentId(s.getId());
            if (!links.isEmpty()) {
                Guardian g = guardianRepository.findById(links.get(0).getGuardianId()).orElse(null);
                if (g != null) {
                    guardianName = g.getFullName();
                    guardianPhone = g.getPhone();
                }
            }

            return new TeacherStudentSummaryDto(
                    s.getId(),
                    s.getAdmissionNumber(),
                    s.getRollNumber(),
                    s.getFullName(),
                    s.getGender(),
                    s.getCurrentClassId(),
                    classNames.getOrDefault(s.getCurrentClassId(), "Class"),
                    s.getCurrentSectionId(),
                    sectionNames.getOrDefault(s.getCurrentSectionId(), "-"),
                    s.getStatus(),
                    s.getPhotoUrl() != null && !s.getPhotoUrl().isBlank() ? "/api/v1/student-portal/photo/" + s.getId() : null,
                    attPct,
                    perfPct,
                    guardianName,
                    guardianPhone
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public TeacherStudentOverviewDto getStudentOverview(UserPrincipal principal, UUID studentId) {
        if (!securityGuard.canAccessStudent(principal, studentId)) {
            throw new UnauthorizedAccessException("Not authorized to view this student record");
        }
        UUID schoolId = principal.getSchoolId();
        Student s = studentRepository.findById(studentId)
                .filter(st -> st.getSchoolId().equals(schoolId) && st.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        String className = s.getCurrentClassId() != null
                ? classRepository.findById(s.getCurrentClassId()).map(SchoolClass::getName).orElse("-") : "-";
        String sectionName = s.getCurrentSectionId() != null
                ? sectionRepository.findById(s.getCurrentSectionId()).map(Section::getName).orElse("-") : "-";

        List<Guardian> guardians = studentGuardianRepository.findByStudentId(s.getId()).stream()
                .map(sg -> guardianRepository.findById(sg.getGuardianId()).orElse(null))
                .filter(Objects::nonNull).toList();

        List<AttendanceRecord> attendance = attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(s.getId());
        long present = attendance.stream().filter(a -> "PRESENT".equalsIgnoreCase(a.getStatus())).count();
        long absent = attendance.stream().filter(a -> "ABSENT".equalsIgnoreCase(a.getStatus())).count();
        long late = attendance.stream().filter(a -> "LATE".equalsIgnoreCase(a.getStatus())).count();
        long leave = attendance.stream().filter(a -> "LEAVE".equalsIgnoreCase(a.getStatus())).count();

        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));
        List<Homework> classHw = s.getCurrentClassId() == null ? List.of()
                : homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(schoolId, s.getCurrentClassId());
        Map<UUID, HomeworkSubmission> subs = submissionRepository.findByStudentIdOrderBySubmittedAtDesc(s.getId())
                .stream().collect(Collectors.toMap(HomeworkSubmission::getHomeworkId, x -> x, (a, b) -> a));

        List<StudentHomeworkProgressItem> hwItems = classHw.stream().map(hw -> {
            HomeworkSubmission sub = subs.get(hw.getId());
            return new StudentHomeworkProgressItem(
                    hw.getId(), hw.getTitle(),
                    subjectNames.getOrDefault(hw.getSubjectId(), "Subject"),
                    hw.getDueDate(),
                    sub != null ? sub.getStatus() : "PENDING",
                    sub != null ? sub.getScore() : null,
                    hw.getMaxScore()
            );
        }).toList();

        List<Examination> exams = examinationRepository.findBySchoolIdOrderByStartDateDesc(schoolId);
        List<StudentExamOverviewItem> examItems = new ArrayList<>();
        for (Examination ex : exams) {
            List<ExamMark> marks = examMarkRepository.findByExaminationIdAndStudentId(ex.getId(), s.getId());
            if (!marks.isEmpty()) {
                BigDecimal total = marks.stream().map(ExamMark::getTotalMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal max = marks.stream().map(ExamMark::getMaxMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                double pct = max.compareTo(BigDecimal.ZERO) > 0
                        ? total.multiply(BigDecimal.valueOf(100)).divide(max, 2, RoundingMode.HALF_UP).doubleValue() : 0.0;
                List<SubjectMarkSummary> subMarks = marks.stream().map(m -> new SubjectMarkSummary(
                        m.getSubjectId(), subjectNames.getOrDefault(m.getSubjectId(), "Subject"),
                        m.getTotalMarks(), m.getMaxMarks(), m.getGrade(), m.isVerified()
                )).toList();
                examItems.add(new StudentExamOverviewItem(ex.getId(), ex.getName(), total, max, pct, subMarks));
            }
        }

        return new TeacherStudentOverviewDto(
                s.getId(), s.getAdmissionNumber(), s.getRollNumber(), s.getFullName(),
                s.getDateOfBirth(), s.getGender(), className, sectionName, s.getStatus(),
                s.getPhotoUrl() != null && !s.getPhotoUrl().isBlank() ? "/api/v1/student-portal/photo/" + s.getId() : null,
                guardians, attendance.size(), present, absent, late, leave,
                hwItems, examItems
        );
    }

    @Transactional(readOnly = true)
    public List<TeacherHomeworkViewDto> listTeacherHomework(UserPrincipal principal, UUID classId, String status) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        UUID schoolId = principal.getSchoolId();
        List<UUID> assignedClasses = securityGuard.getTeacherAssignedClassIds(principal);
        if (classId != null && !assignedClasses.contains(classId)) {
            throw new UnauthorizedAccessException("Not authorized to view homework for this class");
        }
        Map<UUID, String> classNames = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, SchoolClass::getName));
        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));

        List<Homework> list = classId != null
                ? homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(schoolId, classId)
                : homeworkRepository.findBySchoolIdOrderByDueDateDesc(schoolId).stream()
                        .filter(h -> assignedClasses.contains(h.getClassId()) || staff.getId().equals(h.getTeacherId()))
                        .toList();

        return list.stream()
                .filter(h -> status == null || status.isBlank() || status.equalsIgnoreCase(h.getStatus()))
                .map(hw -> {
                    int totalStudents = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(
                            schoolId, hw.getClassId()).size();
                    List<HomeworkSubmission> subs = submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(hw.getId());
                    int evaluated = (int) subs.stream().filter(sub -> "CHECKED".equalsIgnoreCase(sub.getStatus())).count();
                    return new TeacherHomeworkViewDto(
                            hw.getId(), hw.getClassId(), classNames.getOrDefault(hw.getClassId(), "Class"),
                            hw.getSectionId(), hw.getSubjectId(), subjectNames.getOrDefault(hw.getSubjectId(), "Subject"),
                            hw.getTitle(), hw.getDescription(), hw.getAssignedDate(), hw.getDueDate(),
                            hw.getMaxScore(), hw.getAttachmentUrl(), hw.getStatus(),
                            totalStudents, subs.size(), evaluated
                    );
                }).toList();
    }

    @Transactional(readOnly = true)
    public List<TeacherEvaluationItemDto> listEvaluationQueue(UserPrincipal principal, UUID homeworkId, UUID classId, String status) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        if (classId != null && !securityGuard.canAccessClass(principal, classId)) {
            throw new UnauthorizedAccessException("Not authorized for this class");
        }
        return buildEvaluationQueue(principal, staff, homeworkId, classId, status);
    }

    private List<TeacherEvaluationItemDto> buildEvaluationQueue(UserPrincipal principal, Staff staff,
                                                                 UUID homeworkId, UUID classId, String status) {
        UUID schoolId = principal.getSchoolId();
        List<UUID> assignedClasses = securityGuard.getTeacherAssignedClassIds(principal);
        Map<UUID, String> classNames = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, SchoolClass::getName));
        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));

        List<Homework> hws = homeworkRepository.findBySchoolIdOrderByDueDateDesc(schoolId).stream()
                .filter(h -> assignedClasses.contains(h.getClassId()) || staff.getId().equals(h.getTeacherId()))
                .filter(h -> homeworkId == null || homeworkId.equals(h.getId()))
                .filter(h -> classId == null || classId.equals(h.getClassId()))
                .toList();

        List<TeacherEvaluationItemDto> queue = new ArrayList<>();
        for (Homework hw : hws) {
            List<HomeworkSubmission> subs = submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(hw.getId());
            if (subs.isEmpty()) continue;
            Map<UUID, Student> stMap = studentRepository.findAllById(
                    subs.stream().map(HomeworkSubmission::getStudentId).distinct().toList()
            ).stream().collect(Collectors.toMap(Student::getId, s -> s));

            for (HomeworkSubmission sub : subs) {
                if (status != null && !status.isBlank() && !status.equalsIgnoreCase(sub.getStatus())) {
                    continue;
                }
                Student st = stMap.get(sub.getStudentId());
                queue.add(new TeacherEvaluationItemDto(
                        sub.getId(), hw.getId(), hw.getTitle(),
                        hw.getClassId(), classNames.getOrDefault(hw.getClassId(), "Class"),
                        hw.getSubjectId(), subjectNames.getOrDefault(hw.getSubjectId(), "Subject"),
                        hw.getMaxScore(), hw.getDueDate(),
                        sub.getStudentId(),
                        st != null ? st.getFullName() : "Student",
                        st != null ? st.getAdmissionNumber() : "-",
                        sub.getSubmissionText(), sub.getAttachmentUrl(), sub.getSubmittedAt(),
                        sub.getScore(), sub.getTeacherFeedback(), sub.getStatus(),
                        sub.isResubmissionAllowed(), sub.getCheckedAt()
                ));
            }
        }
        queue.sort(Comparator.comparing(TeacherEvaluationItemDto::submittedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return queue;
    }

    @Transactional(readOnly = true)
    public List<TeacherExaminationViewDto> listAuthorizedExaminations(UserPrincipal principal) {
        UUID schoolId = principal.getSchoolId();
        Staff staff = securityGuard.requireTeacherStaff(principal);
        List<ClassSubject> allocations = classSubjectRepository.findBySchoolIdAndTeacherId(schoolId, staff.getId());
        Set<UUID> classIds = allocations.stream().map(ClassSubject::getClassId).collect(Collectors.toSet());
        Map<UUID, String> classNames = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, SchoolClass::getName));
        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));

        return examinationRepository.findBySchoolIdOrderByStartDateDesc(schoolId).stream().map(ex -> {
            List<ExamSchedule> allSchedules = examScheduleRepository.findByExaminationIdOrderByExamDateAsc(ex.getId());
            List<TeacherExamScheduleLine> mySchedules = allSchedules.stream()
                    .filter(sc -> classIds.contains(sc.getClassId()))
                    .map(sc -> new TeacherExamScheduleLine(
                            sc.getId(), sc.getClassId(), classNames.getOrDefault(sc.getClassId(), "Class"),
                            sc.getSubjectId(), subjectNames.getOrDefault(sc.getSubjectId(), "Subject"),
                            sc.getExamDate(), sc.getStartTime(), sc.getEndTime(),
                            sc.getMaxMarks(), sc.getPassingMarks(), sc.getRoomNumber(),
                            securityGuard.canAccessSubjectForClass(principal, sc.getClassId(), sc.getSubjectId())
                    )).toList();
            return new TeacherExaminationViewDto(
                    ex.getId(), ex.getName(), ex.getExamType(),
                    ex.getStartDate(), ex.getEndDate(), ex.getDescription(), ex.isPublished(),
                    mySchedules
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public MarksSheetResponseDto getMarksSheet(UserPrincipal principal, UUID examinationId, UUID classId, UUID subjectId) {
        if (!securityGuard.canAccessSubjectForClass(principal, classId, subjectId)) {
            throw new UnauthorizedAccessException("Teachers may only manage marks for assigned classes and subjects");
        }
        UUID schoolId = principal.getSchoolId();
        Examination exam = examinationRepository.findById(examinationId)
                .filter(e -> e.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Examination not found"));

        List<ExamSchedule> schedules = examScheduleRepository.findByExaminationIdAndClassIdOrderByExamDateAsc(examinationId, classId);
        BigDecimal defaultMax = schedules.stream()
                .filter(s -> subjectId.equals(s.getSubjectId()))
                .map(ExamSchedule::getMaxMarks)
                .findFirst().orElse(BigDecimal.valueOf(100));

        List<Student> students = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(schoolId, classId);
        Map<UUID, ExamMark> markMap = examMarkRepository.findByExaminationId(examinationId).stream()
                .filter(m -> subjectId.equals(m.getSubjectId()))
                .collect(Collectors.toMap(ExamMark::getStudentId, m -> m, (a, b) -> a));

        List<StudentMarkRowDto> rows = students.stream().map(st -> {
            ExamMark m = markMap.get(st.getId());
            return new StudentMarkRowDto(
                    st.getId(), st.getAdmissionNumber(), st.getRollNumber(), st.getFullName(),
                    m != null ? m.getTheoryMarks() : BigDecimal.ZERO,
                    m != null ? m.getPracticalMarks() : BigDecimal.ZERO,
                    m != null ? m.getInternalMarks() : BigDecimal.ZERO,
                    m != null ? m.getTotalMarks() : BigDecimal.ZERO,
                    m != null ? m.getMaxMarks() : defaultMax,
                    m != null ? m.getGrade() : "-",
                    m != null && m.isAbsent(),
                    m != null && m.isVerified(),
                    m != null ? m.getRemarks() : ""
            );
        }).toList();

        List<GradeScale> gradeScales = gradeScaleRepository.findBySchoolIdOrderByMinPercentageDesc(schoolId);
        return new MarksSheetResponseDto(examinationId, exam.getName(), exam.isPublished(), classId, subjectId, defaultMax, gradeScales, rows);
    }

    @Transactional(readOnly = true)
    public ClassPerformanceDto getClassPerformanceAnalytics(UserPrincipal principal, UUID classId, UUID examinationId) {
        List<UUID> assignedClasses = securityGuard.getTeacherAssignedClassIds(principal);
        if (assignedClasses.isEmpty()) {
            return new ClassPerformanceDto(null, "No Class", null, "All Exams", 0, 0, 0, 0, List.of(), List.of());
        }
        UUID effectiveClassId = classId != null ? classId : assignedClasses.get(0);
        if (!assignedClasses.contains(effectiveClassId)) {
            throw new UnauthorizedAccessException("Not authorized to access analytics for this class");
        }
        UUID schoolId = principal.getSchoolId();
        String className = classRepository.findById(effectiveClassId).map(SchoolClass::getName).orElse("Class");
        List<Examination> exams = examinationRepository.findBySchoolIdOrderByStartDateDesc(schoolId);
        Examination selectedExam = examinationId != null
                ? exams.stream().filter(e -> e.getId().equals(examinationId)).findFirst().orElse(exams.isEmpty() ? null : exams.get(0))
                : (exams.isEmpty() ? null : exams.get(0));

        List<Student> students = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(schoolId, effectiveClassId);
        List<Homework> classHw = homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(schoolId, effectiveClassId);
        Map<UUID, List<HomeworkSubmission>> hwSubsByStudent = new HashMap<>();
        for (Homework hw : classHw) {
            for (HomeworkSubmission sub : submissionRepository.findByHomeworkIdOrderBySubmittedAtDesc(hw.getId())) {
                hwSubsByStudent.computeIfAbsent(sub.getStudentId(), k -> new ArrayList<>()).add(sub);
            }
        }

        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));
        List<ExamMark> examMarks = selectedExam == null ? List.of() : examMarkRepository.findByExaminationId(selectedExam.getId());
        Set<UUID> studentIds = students.stream().map(Student::getId).collect(Collectors.toSet());
        List<ExamMark> classExamMarks = examMarks.stream().filter(m -> studentIds.contains(m.getStudentId())).toList();

        Map<UUID, List<ExamMark>> bySubject = classExamMarks.stream().collect(Collectors.groupingBy(ExamMark::getSubjectId));
        List<SubjectAverageDto> subjectAverages = bySubject.entrySet().stream().map(e -> {
            BigDecimal sumTotal = e.getValue().stream().map(ExamMark::getTotalMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal sumMax = e.getValue().stream().map(ExamMark::getMaxMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
            double avgPct = sumMax.compareTo(BigDecimal.ZERO) > 0
                    ? sumTotal.multiply(BigDecimal.valueOf(100)).divide(sumMax, 1, RoundingMode.HALF_UP).doubleValue() : 0.0;
            return new SubjectAverageDto(e.getKey(), subjectNames.getOrDefault(e.getKey(), "Subject"), avgPct, e.getValue().size());
        }).toList();

        double totalAttendancePct = 0.0;
        double totalExamPct = 0.0;
        int examCounter = 0;
        double totalHwRate = 0.0;

        List<StudentProgressRowDto> studentRows = new ArrayList<>();
        for (Student st : students) {
            List<AttendanceRecord> recs = attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(st.getId());
            long present = recs.stream().filter(r -> "PRESENT".equalsIgnoreCase(r.getStatus()) || "LATE".equalsIgnoreCase(r.getStatus())).count();
            double attPct = recs.isEmpty() ? 100.0 : Math.round((present * 1000.0) / recs.size()) / 10.0;
            totalAttendancePct += attPct;

            int submittedCount = hwSubsByStudent.getOrDefault(st.getId(), List.of()).size();
            double hwPct = classHw.isEmpty() ? 100.0 : Math.min(100.0, Math.round((submittedCount * 1000.0) / classHw.size()) / 10.0);
            totalHwRate += hwPct;

            List<ExamMark> stMarks = classExamMarks.stream().filter(m -> m.getStudentId().equals(st.getId())).toList();
            double stExamPct = 0.0;
            if (!stMarks.isEmpty()) {
                BigDecimal got = stMarks.stream().map(ExamMark::getTotalMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal max = stMarks.stream().map(ExamMark::getMaxMarks).reduce(BigDecimal.ZERO, BigDecimal::add);
                stExamPct = max.compareTo(BigDecimal.ZERO) > 0
                        ? got.multiply(BigDecimal.valueOf(100)).divide(max, 1, RoundingMode.HALF_UP).doubleValue() : 0.0;
                totalExamPct += stExamPct;
                examCounter++;
            }
            studentRows.add(new StudentProgressRowDto(
                    st.getId(), st.getAdmissionNumber(), st.getRollNumber(), st.getFullName(),
                    attPct, hwPct, stExamPct, submittedCount, classHw.size()
            ));
        }

        double classAttAvg = students.isEmpty() ? 0.0 : Math.round((totalAttendancePct / students.size()) * 10.0) / 10.0;
        double classHwAvg = students.isEmpty() ? 0.0 : Math.round((totalHwRate / students.size()) * 10.0) / 10.0;
        double classExamAvg = examCounter == 0 ? 0.0 : Math.round((totalExamPct / examCounter) * 10.0) / 10.0;

        return new ClassPerformanceDto(
                effectiveClassId, className,
                selectedExam != null ? selectedExam.getId() : null,
                selectedExam != null ? selectedExam.getName() : "Assessment",
                students.size(), classAttAvg, classExamAvg, classHwAvg,
                subjectAverages, studentRows
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportPerformanceCsv(UserPrincipal principal, UUID classId, UUID examinationId) {
        ClassPerformanceDto dto = getClassPerformanceAnalytics(principal, classId, examinationId);
        StringBuilder sb = new StringBuilder();
        sb.append("Admission Number,Roll Number,Student Name,Attendance %,Homework Completion %,Exam Score %,Assignments Submitted,Total Assignments\n");
        for (StudentProgressRowDto r : dto.students()) {
            sb.append(csv(r.admissionNumber())).append(',')
                    .append(csv(r.rollNumber())).append(',')
                    .append(csv(r.studentName())).append(',')
                    .append(r.attendancePercentage()).append(',')
                    .append(r.homeworkCompletionPercentage()).append(',')
                    .append(r.examPercentage()).append(',')
                    .append(r.submittedAssignments()).append(',')
                    .append(r.totalAssignments()).append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] exportPerformancePdf(UserPrincipal principal, UUID classId, UUID examinationId) {
        ClassPerformanceDto dto = getClassPerformanceAnalytics(principal, classId, examinationId);
        School school = schoolService.getSchoolProfile(principal.getSchoolId());
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(16, 39, 68));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(30, 94, 255));
            Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, new Color(16, 39, 68));
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);

            doc.add(new Paragraph(school.getName(), titleFont));
            doc.add(new Paragraph("CLASS PERFORMANCE & STUDENT PROGRESS REPORT — " + dto.className(), subFont));
            doc.add(new Paragraph("Examination: " + dto.examinationName()
                    + "   |   Class Avg Attendance: " + dto.averageAttendancePercentage()
                    + "%   |   Class Avg Exam: " + dto.averageExamPercentage() + "%", body));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(6);
            table.setWidthPercentage(100);
            for (String h : new String[]{"Adm No", "Roll", "Student Name", "Attendance %", "Homework %", "Exam %"}) {
                table.addCell(new Paragraph(h, bold));
            }
            for (StudentProgressRowDto r : dto.students()) {
                table.addCell(new Paragraph(r.admissionNumber(), body));
                table.addCell(new Paragraph(r.rollNumber() != null ? r.rollNumber() : "-", body));
                table.addCell(new Paragraph(r.studentName(), body));
                table.addCell(new Paragraph(r.attendancePercentage() + "%", body));
                table.addCell(new Paragraph(r.homeworkCompletionPercentage() + "%", body));
                table.addCell(new Paragraph(r.examPercentage() + "%", body));
            }
            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to build class performance PDF", e);
        }
    }

    @Transactional(readOnly = true)
    public List<LessonPlanViewDto> listLessonPlans(UserPrincipal principal, UUID classId, UUID subjectId, String scope, String status) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        UUID schoolId = principal.getSchoolId();
        Map<UUID, String> classNames = classRepository.findBySchoolIdAndActiveTrueOrderByGradeOrderAscNameAsc(schoolId)
                .stream().collect(Collectors.toMap(SchoolClass::getId, SchoolClass::getName));
        Map<UUID, String> subjectNames = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId)
                .stream().collect(Collectors.toMap(Subject::getId, Subject::getName));

        return lessonPlanRepository.findBySchoolIdAndTeacherIdOrderByPlannedDateDesc(schoolId, staff.getId()).stream()
                .filter(lp -> classId == null || classId.equals(lp.getClassId()))
                .filter(lp -> subjectId == null || subjectId.equals(lp.getSubjectId()))
                .filter(lp -> scope == null || scope.isBlank() || scope.equalsIgnoreCase(lp.getPlanScope()))
                .filter(lp -> status == null || status.isBlank() || status.equalsIgnoreCase(lp.getStatus()))
                .map(lp -> new LessonPlanViewDto(
                        lp.getId(), lp.getClassId(), classNames.getOrDefault(lp.getClassId(), "Class"),
                        lp.getSubjectId(), subjectNames.getOrDefault(lp.getSubjectId(), "Subject"),
                        lp.getChapterName(), lp.getTopic(), lp.getLearningObjectives(),
                        lp.getTeachingMethodology(), lp.getRequiredResources(),
                        lp.getPlannedDate(), lp.getPlanScope(), lp.getStatus(), lp.getTeacherNotes()
                )).toList();
    }

    @Transactional
    public LessonPlan createLessonPlan(UserPrincipal principal, LessonPlanDto dto) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        if (!securityGuard.canAccessSubjectForClass(principal, dto.classId(), dto.subjectId())) {
            throw new UnauthorizedAccessException("Not authorized to plan lessons for this class or subject");
        }
        LessonPlan lp = new LessonPlan();
        lp.setSchoolId(principal.getSchoolId());
        lp.setSessionId(schoolService.getCurrentSession(principal.getSchoolId()).getId());
        lp.setClassId(dto.classId());
        lp.setSubjectId(dto.subjectId());
        lp.setTeacherId(staff.getId());
        applyLessonPlanFields(lp, dto);
        return lessonPlanRepository.save(lp);
    }

    @Transactional
    public LessonPlan updateLessonPlan(UserPrincipal principal, UUID planId, LessonPlanDto dto) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        LessonPlan lp = lessonPlanRepository.findById(planId)
                .filter(p -> p.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Lesson plan not found"));
        if (!lp.getTeacherId().equals(staff.getId())) {
            throw new UnauthorizedAccessException("Cannot edit another teacher's lesson plan");
        }
        if (!securityGuard.canAccessSubjectForClass(principal, dto.classId(), dto.subjectId())) {
            throw new UnauthorizedAccessException("Not authorized for the selected class or subject");
        }
        lp.setClassId(dto.classId());
        lp.setSubjectId(dto.subjectId());
        applyLessonPlanFields(lp, dto);
        return lessonPlanRepository.save(lp);
    }

    @Transactional
    public void deleteLessonPlan(UserPrincipal principal, UUID planId) {
        Staff staff = securityGuard.requireTeacherStaff(principal);
        LessonPlan lp = lessonPlanRepository.findById(planId)
                .filter(p -> p.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Lesson plan not found"));
        if (!lp.getTeacherId().equals(staff.getId())) {
            throw new UnauthorizedAccessException("Cannot delete another teacher's lesson plan");
        }
        lessonPlanRepository.delete(lp);
    }

    @Transactional(readOnly = true)
    public List<RecipientOptionDto> listAuthorizedRecipients(UserPrincipal principal) {
        UUID schoolId = principal.getSchoolId();
        List<UUID> assignedClasses = securityGuard.getTeacherAssignedClassIds(principal);
        Map<UUID, RecipientOptionDto> map = new LinkedHashMap<>();

        // Staff / Principal / Admins in the same school
        List<User> schoolUsers = userRepository.searchUsers(schoolId, null, PageRequest.of(0, 200)).getContent();
        for (User u : schoolUsers) {
            if (u.getId().equals(principal.getUserId())) continue;
            String roleCodes = u.getRoles().stream().map(r -> r.getCode()).collect(Collectors.joining(", "));
            boolean isSchoolStaff = u.getRoles().stream().anyMatch(r -> !r.getCode().equals("STUDENT") && !r.getCode().equals("PARENT"));
            if (isSchoolStaff) {
                map.put(u.getId(), new RecipientOptionDto(u.getId(), u.getFullName(), "STAFF", roleCodes));
            }
        }

        // Parents of students in assigned classes
        for (UUID cid : assignedClasses) {
            List<Student> sts = studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(schoolId, cid);
            for (Student st : sts) {
                for (StudentGuardian sg : studentGuardianRepository.findByStudentId(st.getId())) {
                    guardianRepository.findById(sg.getGuardianId()).ifPresent(g -> {
                        if (g.getUserId() != null && !g.getUserId().equals(principal.getUserId())) {
                            map.put(g.getUserId(), new RecipientOptionDto(
                                    g.getUserId(),
                                    g.getFullName(),
                                    "PARENT",
                                    "Parent of " + st.getFullName()
                            ));
                        }
                    });
                }
            }
        }
        return new ArrayList<>(map.values());
    }

    private void applyLessonPlanFields(LessonPlan lp, LessonPlanDto dto) {
        lp.setChapterName(dto.chapterName().trim());
        lp.setTopic(dto.topic().trim());
        lp.setLearningObjectives(dto.learningObjectives().trim());
        lp.setTeachingMethodology(dto.teachingMethodology());
        lp.setRequiredResources(dto.requiredResources());
        lp.setPlannedDate(dto.plannedDate());
        String scope = dto.planScope() != null ? dto.planScope().trim().toUpperCase() : "DAILY";
        lp.setPlanScope(Set.of("DAILY", "WEEKLY", "MONTHLY").contains(scope) ? scope : "DAILY");
        String st = dto.status() != null ? dto.status().trim().toUpperCase() : "PLANNED";
        lp.setStatus(Set.of("PLANNED", "IN_PROGRESS", "COMPLETED", "DEFERRED").contains(st) ? st : "PLANNED");
        lp.setTeacherNotes(dto.teacherNotes());
    }

    private Map<UUID, String> buildTeacherNameMap(UUID schoolId) {
        List<Staff> staff = staffRepository.findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId);
        List<UUID> userIds = staff.stream().map(Staff::getUserId).filter(Objects::nonNull).toList();
        Map<UUID, String> users = userIds.isEmpty() ? Map.of() :
                userRepository.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, User::getFullName));
        return staff.stream().collect(Collectors.toMap(
                Staff::getId,
                s -> s.getUserId() != null ? users.getOrDefault(s.getUserId(), s.getEmployeeCode()) : s.getEmployeeCode()
        ));
    }

    private String resolvePhotoUrl(Staff staff) {
        if (staff.getPhotoUrl() == null || staff.getPhotoUrl().isBlank()) return null;
        return "/api/v1/teacher-portal/photo/" + staff.getId();
    }

    private int dayOrder(String day) {
        return switch (day == null ? "" : day.toUpperCase()) {
            case "MON", "MONDAY" -> 1;
            case "TUE", "TUESDAY" -> 2;
            case "WED", "WEDNESDAY" -> 3;
            case "THU", "THURSDAY" -> 4;
            case "FRI", "FRIDAY" -> 5;
            case "SAT", "SATURDAY" -> 6;
            default -> 7;
        };
    }

    private String csv(String v) {
        if (v == null) return "";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }

    public record PhotoDownload(Resource resource, String contentType) {}

    public record UpdateTeacherProfileDto(String phone, String address, String emergencyContact, String bio) {}

    public record TeacherTimetableView(
            UUID id, UUID classId, String className, String sectionName,
            UUID subjectId, String subjectName, String dayOfWeek, int periodNumber,
            LocalTime startTime, LocalTime endTime, String roomNumber
    ) {}

    public record TeacherMessagePreview(
            UUID id, UUID senderId, String senderName, String subject, String body, boolean read, Instant createdAt
    ) {}

    public record TeacherDashboardDto(
            UUID staffId, String employeeCode, String fullName, String designation, String departmentName,
            String photoUrl, List<String> assignedSubjects, List<String> assignedClasses,
            LocalDate todayDate, int totalAssignedStudents, int todayClassesCount,
            int pendingAssignmentsToReview, int pendingAttendanceCount, int upcomingExaminationsCount,
            long unreadNotifications,
            List<TeacherTimetableView> todayTimetable,
            List<TeacherTimetableView> weeklyTimetable,
            List<TeacherEvaluationItemDto> pendingEvaluations,
            List<Examination> upcomingExaminations,
            List<Announcement> recentAnnouncements,
            List<TeacherMessagePreview> recentMessages,
            List<SchoolEvent> upcomingEvents
    ) {}

    public record TeacherProfileResponseDto(
            UUID staffId, String employeeCode, String fullName, String email, String phone,
            String designation, String departmentName, String qualification, BigDecimal experienceYears,
            String employmentType, LocalDate joiningDate, String address, String emergencyContact,
            String bio, String subjectsSummary, String photoUrl,
            List<String> assignedSubjects, List<String> assignedClasses
    ) {}

    public record TeacherClassAssignmentDto(
            UUID allocationId, UUID classId, String classCode, String className,
            UUID sectionId, String sectionName, String roomNumber,
            UUID subjectId, String subjectCode, String subjectName,
            int periodsPerWeek, int totalStudents, String classTeacherName
    ) {}

    public record TeacherStudentSummaryDto(
            UUID id, String admissionNumber, String rollNumber, String fullName, String gender,
            UUID classId, String className, UUID sectionId, String sectionName,
            String status, String photoUrl, double attendancePercentage, double academicPercentage,
            String guardianName, String guardianPhone
    ) {}

    public record StudentHomeworkProgressItem(
            UUID homeworkId, String title, String subjectName, LocalDate dueDate,
            String status, BigDecimal score, BigDecimal maxScore
    ) {}

    public record SubjectMarkSummary(
            UUID subjectId, String subjectName, BigDecimal totalMarks, BigDecimal maxMarks, String grade, boolean verified
    ) {}

    public record StudentExamOverviewItem(
            UUID examinationId, String examinationName, BigDecimal totalMarks, BigDecimal maxMarks,
            double percentage, List<SubjectMarkSummary> subjectMarks
    ) {}

    public record TeacherStudentOverviewDto(
            UUID id, String admissionNumber, String rollNumber, String fullName,
            LocalDate dateOfBirth, String gender, String className, String sectionName, String status,
            String photoUrl, List<Guardian> guardians,
            long totalAttendanceDays, long presentDays, long absentDays, long lateDays, long leaveDays,
            List<StudentHomeworkProgressItem> homeworkHistory,
            List<StudentExamOverviewItem> examResults
    ) {}

    public record TeacherHomeworkViewDto(
            UUID id, UUID classId, String className, UUID sectionId, UUID subjectId, String subjectName,
            String title, String description, LocalDate assignedDate, LocalDate dueDate,
            BigDecimal maxScore, String attachmentUrl, String status,
            int totalClassStudents, int submittedCount, int evaluatedCount
    ) {}

    public record TeacherEvaluationItemDto(
            UUID submissionId, UUID homeworkId, String homeworkTitle,
            UUID classId, String className, UUID subjectId, String subjectName,
            BigDecimal maxScore, LocalDate dueDate,
            UUID studentId, String studentName, String admissionNumber,
            String submissionText, String attachmentUrl, Instant submittedAt,
            BigDecimal score, String teacherFeedback, String status,
            boolean resubmissionAllowed, Instant checkedAt
    ) {}

    public record TeacherExamScheduleLine(
            UUID scheduleId, UUID classId, String className, UUID subjectId, String subjectName,
            LocalDate examDate, LocalTime startTime, LocalTime endTime,
            BigDecimal maxMarks, BigDecimal passingMarks, String roomNumber, boolean canEnterMarks
    ) {}

    public record TeacherExaminationViewDto(
            UUID id, String name, String examType, LocalDate startDate, LocalDate endDate,
            String description, boolean published, List<TeacherExamScheduleLine> schedules
    ) {}

    public record StudentMarkRowDto(
            UUID studentId, String admissionNumber, String rollNumber, String studentName,
            BigDecimal theoryMarks, BigDecimal practicalMarks, BigDecimal internalMarks,
            BigDecimal totalMarks, BigDecimal maxMarks, String grade,
            boolean absent, boolean verified, String remarks
    ) {}

    public record MarksSheetResponseDto(
            UUID examinationId, String examinationName, boolean published,
            UUID classId, UUID subjectId, BigDecimal defaultMaxMarks,
            List<GradeScale> gradeScales, List<StudentMarkRowDto> rows
    ) {}

    public record SubjectAverageDto(UUID subjectId, String subjectName, double averagePercentage, int entriesCount) {}

    public record StudentProgressRowDto(
            UUID studentId, String admissionNumber, String rollNumber, String studentName,
            double attendancePercentage, double homeworkCompletionPercentage, double examPercentage,
            int submittedAssignments, int totalAssignments
    ) {}

    public record ClassPerformanceDto(
            UUID classId, String className, UUID examinationId, String examinationName,
            int totalStudents, double averageAttendancePercentage, double averageExamPercentage,
            double averageHomeworkCompletionPercentage,
            List<SubjectAverageDto> subjectAverages, List<StudentProgressRowDto> students
    ) {}

    public record LessonPlanViewDto(
            UUID id, UUID classId, String className, UUID subjectId, String subjectName,
            String chapterName, String topic, String learningObjectives,
            String teachingMethodology, String requiredResources,
            LocalDate plannedDate, String planScope, String status, String teacherNotes
    ) {}

    public record LessonPlanDto(
            @NotNull UUID classId, @NotNull UUID subjectId,
            @NotBlank String chapterName, @NotBlank String topic, @NotBlank String learningObjectives,
            String teachingMethodology, String requiredResources,
            @NotNull LocalDate plannedDate, String planScope, String status, String teacherNotes
    ) {}

    public record RecipientOptionDto(UUID userId, String fullName, String category, String detail) {}
}
