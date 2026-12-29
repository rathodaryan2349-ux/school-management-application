package com.school.erp.studentportal;

import com.school.erp.academic.*;
import com.school.erp.attendance.AttendanceService;
import com.school.erp.audit.AuditService;
import com.school.erp.certificates.Certificate;
import com.school.erp.certificates.CertificateRepository;
import com.school.erp.common.FileStorageService;
import com.school.erp.communication.*;
import com.school.erp.events.SchoolEvent;
import com.school.erp.events.SchoolEventRepository;
import com.school.erp.examination.Examination;
import com.school.erp.examination.ExaminationService;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.fees.FeeInvoice;
import com.school.erp.fees.FeeInvoiceRepository;
import com.school.erp.library.Book;
import com.school.erp.library.BookIssueRepository;
import com.school.erp.library.BookRepository;
import com.school.erp.school.AcademicSession;
import com.school.erp.school.AcademicSessionRepository;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.*;
import com.school.erp.transport.*;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class StudentPortalService {

    private static final Set<String> RESTRICTED_CHANGE_FIELDS = Set.of(
            "FIRST_NAME", "LAST_NAME", "DATE_OF_BIRTH", "GENDER", "BLOOD_GROUP", "GUARDIAN_NAME", "GUARDIAN_PHONE", "SECTION_TRANSFER"
    );

    private static final Set<String> PHOTO_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

    private final SecurityGuard securityGuard;
    private final StudentRepository studentRepository;
    private final StudentService studentService;
    private final StudentDocumentRepository studentDocumentRepository;
    private final SchoolClassRepository classRepository;
    private final SectionRepository sectionRepository;
    private final AcademicSessionRepository sessionRepository;
    private final AcademicService academicService;
    private final AttendanceService attendanceService;
    private final ExaminationService examinationService;
    private final ClassSubjectRepository classSubjectRepository;
    private final SubjectRepository subjectRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final FeeInvoiceRepository feeInvoiceRepository;
    private final AnnouncementRepository announcementRepository;
    private final NotificationRepository notificationRepository;
    private final MessageRepository messageRepository;
    private final SchoolEventRepository schoolEventRepository;
    private final BookRepository bookRepository;
    private final BookIssueRepository bookIssueRepository;
    private final StudentTransportAllocationRepository transportAllocationRepository;
    private final TransportRouteRepository transportRouteRepository;
    private final TransportStopRepository transportStopRepository;
    private final VehicleRepository vehicleRepository;
    private final CertificateRepository certificateRepository;
    private final StudentProfileChangeRequestRepository changeRequestRepository;
    private final LibraryBookRequestRepository bookRequestRepository;
    private final CertificateRequestRepository certificateRequestRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final StudentPreferenceRepository preferenceRepository;
    private final FileStorageService fileStorageService;
    private final AuditService auditService;

    public StudentPortalService(SecurityGuard securityGuard,
                                StudentRepository studentRepository,
                                StudentService studentService,
                                StudentDocumentRepository studentDocumentRepository,
                                SchoolClassRepository classRepository,
                                SectionRepository sectionRepository,
                                AcademicSessionRepository sessionRepository,
                                AcademicService academicService,
                                AttendanceService attendanceService,
                                ExaminationService examinationService,
                                ClassSubjectRepository classSubjectRepository,
                                SubjectRepository subjectRepository,
                                StaffRepository staffRepository,
                                UserRepository userRepository,
                                FeeInvoiceRepository feeInvoiceRepository,
                                AnnouncementRepository announcementRepository,
                                NotificationRepository notificationRepository,
                                MessageRepository messageRepository,
                                SchoolEventRepository schoolEventRepository,
                                BookRepository bookRepository,
                                BookIssueRepository bookIssueRepository,
                                StudentTransportAllocationRepository transportAllocationRepository,
                                TransportRouteRepository transportRouteRepository,
                                TransportStopRepository transportStopRepository,
                                VehicleRepository vehicleRepository,
                                CertificateRepository certificateRepository,
                                StudentProfileChangeRequestRepository changeRequestRepository,
                                LibraryBookRequestRepository bookRequestRepository,
                                CertificateRequestRepository certificateRequestRepository,
                                SupportTicketRepository supportTicketRepository,
                                StudentPreferenceRepository preferenceRepository,
                                FileStorageService fileStorageService,
                                AuditService auditService) {
        this.securityGuard = securityGuard;
        this.studentRepository = studentRepository;
        this.studentService = studentService;
        this.studentDocumentRepository = studentDocumentRepository;
        this.classRepository = classRepository;
        this.sectionRepository = sectionRepository;
        this.sessionRepository = sessionRepository;
        this.academicService = academicService;
        this.attendanceService = attendanceService;
        this.examinationService = examinationService;
        this.classSubjectRepository = classSubjectRepository;
        this.subjectRepository = subjectRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.feeInvoiceRepository = feeInvoiceRepository;
        this.announcementRepository = announcementRepository;
        this.notificationRepository = notificationRepository;
        this.messageRepository = messageRepository;
        this.schoolEventRepository = schoolEventRepository;
        this.bookRepository = bookRepository;
        this.bookIssueRepository = bookIssueRepository;
        this.transportAllocationRepository = transportAllocationRepository;
        this.transportRouteRepository = transportRouteRepository;
        this.transportStopRepository = transportStopRepository;
        this.vehicleRepository = vehicleRepository;
        this.certificateRepository = certificateRepository;
        this.changeRequestRepository = changeRequestRepository;
        this.bookRequestRepository = bookRequestRepository;
        this.certificateRequestRepository = certificateRequestRepository;
        this.supportTicketRepository = supportTicketRepository;
        this.preferenceRepository = preferenceRepository;
        this.fileStorageService = fileStorageService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public StudentDashboardDto getDashboard(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        UUID schoolId = principal.getSchoolId();
        StudentContextNames ctx = resolveStudentContextNames(student);

        AttendanceService.StudentAttendanceSummary attendance = attendanceService.getStudentAttendance(principal, student.getId(), null, null);

        List<AcademicService.StudentHomeworkDto> allHomework = academicService.listMyHomework(principal);
        List<AcademicService.StudentHomeworkDto> pendingHomework = allHomework.stream()
                .filter(h -> "PENDING".equals(h.status()) || "OVERDUE".equals(h.status()))
                .limit(5)
                .toList();
        long pendingHomeworkCount = allHomework.stream()
                .filter(h -> "PENDING".equals(h.status()) || "OVERDUE".equals(h.status()))
                .count();

        String todayDay = LocalDate.now().getDayOfWeek() == DayOfWeek.SUNDAY ? "MONDAY" : LocalDate.now().getDayOfWeek().name();
        Map<UUID, String> subjectNames = subjectMap(schoolId);
        Map<UUID, String> teacherNames = teacherNameMap(schoolId);
        List<TimetableSlotView> todaySlots = student.getCurrentClassId() == null ? List.of() :
                academicService.getTimetable(schoolId, student.getCurrentClassId(), null).stream()
                        .filter(slot -> todayDay.equalsIgnoreCase(slot.getDayOfWeek()))
                        .sorted(Comparator.comparingInt(com.school.erp.academic.TimetableSlot::getPeriodNumber))
                        .map(slot -> new TimetableSlotView(
                                slot.getId(), slot.getDayOfWeek(), slot.getPeriodNumber(),
                                slot.getStartTime().toString(), slot.getEndTime().toString(),
                                slot.getSubjectId(), subjectNames.getOrDefault(slot.getSubjectId(), "Subject"),
                                slot.getTeacherId(), slot.getTeacherId() != null ? teacherNames.getOrDefault(slot.getTeacherId(), "Faculty") : "Faculty",
                                slot.getRoomNumber()))
                        .toList();

        List<Examination> upcomingExams = examinationService.listUpcomingExaminations(schoolId).stream().limit(5).toList();
        List<Examination> publishedExams = examinationService.listExaminations(schoolId, true);
        ExaminationService.ReportCardDto latestResult = null;
        for (Examination ex : publishedExams) {
            try {
                ExaminationService.ReportCardDto rc = examinationService.getStudentReportCard(principal, ex.getId(), student.getId());
                if (rc.subjects() != null && !rc.subjects().isEmpty()) {
                    latestResult = rc;
                    break;
                }
            } catch (Exception ignored) {
                // Skip exams without student marks
            }
        }

        List<FeeInvoice> invoices = feeInvoiceRepository.findByStudentIdOrderByIssueDateDesc(student.getId());
        BigDecimal totalBilled = invoices.stream().map(FeeInvoice::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaid = invoices.stream().map(FeeInvoice::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = totalBilled.subtract(totalPaid).max(BigDecimal.ZERO);
        long unpaidCount = invoices.stream().filter(i -> !"PAID".equalsIgnoreCase(i.getStatus())).count();
        LocalDate nextDueDate = invoices.stream()
                .filter(i -> !"PAID".equalsIgnoreCase(i.getStatus()))
                .map(FeeInvoice::getDueDate)
                .filter(Objects::nonNull)
                .min(LocalDate::compareTo)
                .orElse(null);

        List<Announcement> announcements = announcementRepository.findBySchoolIdAndActiveTrueOrderByPublishedAtDesc(schoolId).stream()
                .filter(a -> ("ALL".equalsIgnoreCase(a.getAudienceRole()) || "STUDENT".equalsIgnoreCase(a.getAudienceRole()))
                        && (a.getTargetClassId() == null || a.getTargetClassId().equals(student.getCurrentClassId())))
                .limit(5)
                .toList();

        Instant now = Instant.now();
        List<SchoolEvent> upcomingEvents = schoolEventRepository.findBySchoolIdOrderByStartDatetimeAsc(schoolId).stream()
                .filter(ev -> ev.getStartDatetime() == null || !ev.getStartDatetime().isBefore(now.minusSeconds(86400)))
                .limit(5)
                .toList();

        long unreadNotifications = notificationRepository.countByUserIdAndReadFalse(principal.getUserId());

        List<Message> rawMsgs = messageRepository.findInboxAndSent(principal.getUserId());
        Set<UUID> msgUserIds = rawMsgs.stream()
                .flatMap(m -> java.util.stream.Stream.of(m.getSenderId(), m.getRecipientId()))
                .collect(Collectors.toSet());
        Map<UUID, String> userNames = userRepository.findAllById(msgUserIds).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
        List<MessagePreviewView> recentMessages = rawMsgs.stream()
                .filter(m -> m.getRecipientId().equals(principal.getUserId()))
                .limit(4)
                .map(m -> new MessagePreviewView(
                        m.getId(), m.getSenderId(), userNames.getOrDefault(m.getSenderId(), "Staff Member"),
                        m.getSubject(), m.getBody(), m.isRead(), m.getCreatedAt()))
                .toList();

        return new StudentDashboardDto(
                LocalDate.now(),
                student,
                ctx.className(), ctx.sectionName(), ctx.sessionName(),
                attendance,
                todayDay,
                todaySlots,
                pendingHomeworkCount,
                pendingHomework,
                upcomingExams,
                latestResult,
                new FeeSummaryDto(totalBilled, totalPaid, outstanding, unpaidCount, nextDueDate),
                announcements,
                upcomingEvents,
                unreadNotifications,
                recentMessages
        );
    }

    @Transactional(readOnly = true)
    public StudentProfileResponseDto getProfile(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        StudentService.StudentDetailDto detail = studentService.getStudentDetail(principal, student.getId());
        StudentContextNames ctx = resolveStudentContextNames(student);
        List<StudentProfileChangeRequest> requests = changeRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId());
        return new StudentProfileResponseDto(detail, ctx.className(), ctx.sectionName(), ctx.sessionName(), requests);
    }

    @Transactional
    public Student updatePermittedProfile(UserPrincipal principal, UpdatePermittedProfileDto dto) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        if (dto.phone() != null) student.setPhone(dto.phone().trim());
        if (dto.email() != null && !dto.email().isBlank()) student.setEmail(dto.email().trim());
        if (dto.address() != null) student.setAddress(dto.address().trim());
        if (dto.city() != null) student.setCity(dto.city().trim());
        if (dto.state() != null) student.setState(dto.state().trim());
        if (dto.postalCode() != null) student.setPostalCode(dto.postalCode().trim());
        Student saved = studentRepository.save(student);
        auditService.log(principal.getSchoolId(), principal.getUserId(), principal.getUsername(),
                "STUDENT_SELF_PROFILE_UPDATE", "STUDENT", saved.getId().toString(),
                "Updated permitted contact & address details", null);
        return saved;
    }

    @Transactional
    public Student uploadPhoto(UserPrincipal principal, MultipartFile file) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String ext = original.contains(".") ? original.substring(original.lastIndexOf('.') + 1).toLowerCase() : "";
        if (!PHOTO_EXTENSIONS.contains(ext)) {
            throw new BusinessRuleException("Profile photo must be JPG, JPEG, PNG, or WEBP");
        }
        if (file.getSize() > 5L * 1024 * 1024) {
            throw new BusinessRuleException("Profile photo must be smaller than 5MB");
        }
        var stored = fileStorageService.store(file, "student-photos/" + student.getId());
        StudentDocument doc = new StudentDocument();
        doc.setSchoolId(principal.getSchoolId());
        doc.setStudentId(student.getId());
        doc.setDocumentType("PROFILE_PHOTO");
        doc.setTitle("Student Profile Photo");
        doc.setFilePath(stored.relativePath());
        doc.setContentType(stored.contentType());
        doc.setFileSize(stored.size());
        doc.setUploadedBy(principal.getUserId());
        studentDocumentRepository.save(doc);

        student.setPhotoUrl("/student-portal/photo/" + student.getId());
        return studentRepository.save(student);
    }

    @Transactional(readOnly = true)
    public PhotoDownload loadPhoto(UserPrincipal principal, UUID studentId) {
        if (!securityGuard.canAccessStudent(principal, studentId)) {
            throw new UnauthorizedAccessException("Not authorized to view student photograph");
        }
        StudentDocument doc = studentDocumentRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .filter(d -> "PROFILE_PHOTO".equalsIgnoreCase(d.getDocumentType()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("No profile photo uploaded"));
        String ct = (doc.getContentType() != null && !doc.getContentType().isBlank()) ? doc.getContentType() : "image/jpeg";
        return new PhotoDownload(fileStorageService.loadAsResource(doc.getFilePath()), ct);
    }

    @Transactional
    public StudentProfileChangeRequest submitProfileChangeRequest(UserPrincipal principal, ProfileChangeDto dto) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        String field = dto.fieldName().trim().toUpperCase();
        if (!RESTRICTED_CHANGE_FIELDS.contains(field)) {
            throw new BusinessRuleException("Unsupported restricted profile field: " + field);
        }
        StudentProfileChangeRequest req = new StudentProfileChangeRequest();
        req.setSchoolId(principal.getSchoolId());
        req.setStudentId(student.getId());
        req.setRequestedByUserId(principal.getUserId());
        req.setFieldName(field);
        req.setCurrentValue(resolveCurrentFieldValue(student, field));
        req.setRequestedValue(dto.requestedValue().trim());
        req.setReason(dto.reason());
        req.setStatus("PENDING");
        return changeRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public List<StudentProfileChangeRequest> listAllChangeRequests(UUID schoolId) {
        return changeRequestRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional
    public StudentProfileChangeRequest reviewChangeRequest(UserPrincipal principal, UUID id, ReviewDecisionDto dto) {
        StudentProfileChangeRequest req = changeRequestRepository.findById(id)
                .filter(r -> r.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Profile change request not found"));
        req.setStatus(dto.approved() ? "APPROVED" : "REJECTED");
        req.setReviewedBy(principal.getUserId());
        req.setReviewRemarks(dto.remarks());
        if (dto.approved()) {
            studentRepository.findById(req.getStudentId()).ifPresent(st -> {
                switch (req.getFieldName()) {
                    case "FIRST_NAME" -> st.setFirstName(req.getRequestedValue());
                    case "LAST_NAME" -> st.setLastName(req.getRequestedValue());
                    case "BLOOD_GROUP" -> st.setBloodGroup(req.getRequestedValue());
                    case "GENDER" -> st.setGender(req.getRequestedValue().toUpperCase());
                    case "DATE_OF_BIRTH" -> st.setDateOfBirth(LocalDate.parse(req.getRequestedValue()));
                    default -> { /* Manual handling */ }
                }
                studentRepository.save(st);
            });
        }
        return changeRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public StudentAcademicsOverviewDto getStudentAcademics(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        UUID schoolId = principal.getSchoolId();
        StudentContextNames ctx = resolveStudentContextNames(student);
        if (student.getCurrentClassId() == null) {
            return new StudentAcademicsOverviewDto(ctx.className(), ctx.sectionName(), ctx.sessionName(), List.of(), List.of());
        }
        Map<UUID, Subject> subjects = subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId).stream()
                .collect(Collectors.toMap(Subject::getId, s -> s));
        Map<UUID, String> teachers = teacherNameMap(schoolId);
        List<ClassSubject> allocations = classSubjectRepository.findBySchoolIdAndClassId(schoolId, student.getCurrentClassId());

        List<SubjectCardView> cards = allocations.stream().map(cs -> {
            Subject sub = subjects.get(cs.getSubjectId());
            return new SubjectCardView(
                    cs.getSubjectId(),
                    sub != null ? sub.getCode() : "",
                    sub != null ? sub.getName() : "Subject",
                    sub != null ? sub.getSubjectType() : "CORE",
                    cs.getTeacherId(),
                    cs.getTeacherId() != null ? teachers.getOrDefault(cs.getTeacherId(), "Assigned Faculty") : "Assigned Faculty",
                    cs.getPeriodsPerWeek(),
                    sub != null && sub.getMaxMarks() != null ? sub.getMaxMarks().intValue() : 100
            );
        }).toList();

        List<SyllabusUnitView> syllabus = academicService.listSyllabus(schoolId, student.getCurrentClassId()).stream()
                .map(item -> {
                    Subject sub = subjects.get(item.getSubjectId());
                    return new SyllabusUnitView(
                            item.getId(), item.getSubjectId(), sub != null ? sub.getName() : "Subject",
                            item.getUnitNumber(), item.getTitle(), item.getDescription(),
                            item.getTargetDate(), item.getCompletionPercent(), item.getStatus());
                })
                .toList();

        return new StudentAcademicsOverviewDto(ctx.className(), ctx.sectionName(), ctx.sessionName(), cards, syllabus);
    }

    @Transactional(readOnly = true)
    public StudentTransportDto getStudentTransport(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        Optional<StudentTransportAllocation> allocOpt = transportAllocationRepository.findByStudentIdAndActiveTrue(student.getId());
        if (allocOpt.isEmpty()) {
            return new StudentTransportDto(false, null, null, null, List.of(), false);
        }
        StudentTransportAllocation alloc = allocOpt.get();
        TransportRoute route = transportRouteRepository.findById(alloc.getRouteId()).orElse(null);
        Vehicle vehicle = (route != null && route.getVehicleId() != null)
                ? vehicleRepository.findById(route.getVehicleId()).orElse(null)
                : null;
        TransportStop assignedStop = alloc.getStopId() != null
                ? transportStopRepository.findById(alloc.getStopId()).orElse(null)
                : null;
        List<TransportStop> routeStops = route != null
                ? transportStopRepository.findByRouteIdOrderByStopOrderAsc(route.getId())
                : List.of();
        boolean realGps = vehicle != null && vehicle.getGpsDeviceId() != null && !vehicle.getGpsDeviceId().isBlank();
        return new StudentTransportDto(true, route, vehicle, assignedStop, routeStops, realGps);
    }

    @Transactional(readOnly = true)
    public List<RecipientOptionDto> listAuthorizedRecipients(UserPrincipal principal) {
        List<User> users = userRepository.searchUsers(principal.getSchoolId(), null, PageRequest.of(0, 200)).getContent();
        return users.stream()
                .filter(u -> !u.getId().equals(principal.getUserId()) && u.isActive())
                .filter(u -> u.getRoles().stream().anyMatch(r -> Set.of(
                        "TEACHER", "PRINCIPAL", "SCHOOL_ADMIN", "SUPER_ADMIN", "LIBRARIAN", "TRANSPORT_MANAGER", "RECEPTIONIST", "ACCOUNTANT"
                ).contains(r.getCode())))
                .map(u -> new RecipientOptionDto(
                        u.getId(), u.getFullName(),
                        u.getRoles().stream().map(r -> r.getName()).collect(Collectors.joining(", "))))
                .sorted(Comparator.comparing(RecipientOptionDto::fullName))
                .toList();
    }

    @Transactional
    public LibraryBookRequest createBookRequest(UserPrincipal principal, CreateBookRequestDto dto) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        Book book = bookRepository.findById(dto.bookId())
                .filter(b -> b.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Book not found in school catalog"));
        boolean alreadyIssued = bookIssueRepository.findByBorrowerUserIdOrderByCreatedAtDesc(principal.getUserId()).stream()
                .anyMatch(bi -> bi.getBookId().equals(book.getId()) && "ISSUED".equalsIgnoreCase(bi.getStatus()));
        if (alreadyIssued) {
            throw new BusinessRuleException("This book is already issued to your account");
        }
        boolean alreadyPending = bookRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .anyMatch(r -> r.getBookId().equals(book.getId()) && "PENDING".equalsIgnoreCase(r.getStatus()));
        if (alreadyPending) {
            throw new BusinessRuleException("You already have a pending request for this book");
        }
        LibraryBookRequest req = new LibraryBookRequest();
        req.setSchoolId(principal.getSchoolId());
        req.setBookId(book.getId());
        req.setStudentId(student.getId());
        req.setRequesterUserId(principal.getUserId());
        req.setNotes(dto.notes());
        req.setStatus("PENDING");
        return bookRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public List<LibraryBookRequest> listMyBookRequests(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        return bookRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId());
    }

    @Transactional
    public LibraryBookRequest reviewBookRequest(UserPrincipal principal, UUID id, String status) {
        LibraryBookRequest req = bookRequestRepository.findById(id)
                .filter(r -> r.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Book request not found"));
        req.setStatus(status.trim().toUpperCase());
        req.setReviewedBy(principal.getUserId());
        return bookRequestRepository.save(req);
    }

    @Transactional
    public CertificateRequest createCertificateRequest(UserPrincipal principal, CreateCertificateRequestDto dto) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        String certType = dto.certificateType().trim().toUpperCase();
        boolean pendingSame = certificateRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .anyMatch(r -> r.getCertificateType().equalsIgnoreCase(certType) && "PENDING".equalsIgnoreCase(r.getStatus()));
        if (pendingSame) {
            throw new BusinessRuleException("A " + certType + " certificate request is already pending approval");
        }
        CertificateRequest req = new CertificateRequest();
        req.setSchoolId(principal.getSchoolId());
        req.setStudentId(student.getId());
        req.setRequesterUserId(principal.getUserId());
        req.setCertificateType(certType);
        req.setPurpose(dto.purpose().trim());
        req.setNotes(dto.notes());
        req.setStatus("PENDING");
        return certificateRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public List<CertificateRequest> listMyCertificateRequests(UserPrincipal principal) {
        Student student = securityGuard.requireStudentByPrincipal(principal);
        return certificateRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId());
    }

    @Transactional(readOnly = true)
    public List<CertificateRequest> listAllCertificateRequests(UUID schoolId) {
        return certificateRequestRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional
    public CertificateRequest reviewCertificateRequest(UserPrincipal principal, UUID id, ReviewDecisionDto dto) {
        CertificateRequest req = certificateRequestRepository.findById(id)
                .filter(r -> r.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Certificate request not found"));
        req.setReviewedBy(principal.getUserId());
        req.setReviewRemarks(dto.remarks());
        if (dto.approved()) {
            Certificate cert = new Certificate();
            cert.setSchoolId(principal.getSchoolId());
            cert.setStudentId(req.getStudentId());
            cert.setCertificateType(req.getCertificateType());
            cert.setCertificateNumber("CERT-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
            cert.setVerificationCode("VRF-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase());
            cert.setIssueDate(LocalDate.now());
            cert.setPurpose(req.getPurpose());
            cert.setRemarks(dto.remarks());
            cert.setIssuedBy(principal.getUserId());
            Certificate saved = certificateRepository.save(cert);
            req.setCertificateId(saved.getId());
            req.setStatus("ISSUED");
        } else {
            req.setStatus("REJECTED");
        }
        return certificateRequestRepository.save(req);
    }

    @Transactional
    public SupportTicket createSupportTicket(UserPrincipal principal, CreateSupportTicketDto dto) {
        UUID studentId = securityGuard.findStudentByPrincipal(principal).map(Student::getId).orElse(null);
        SupportTicket ticket = new SupportTicket();
        ticket.setSchoolId(principal.getSchoolId());
        ticket.setTicketNumber("TKT-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        ticket.setUserId(principal.getUserId());
        ticket.setStudentId(studentId);
        ticket.setCategory(dto.category() == null ? "GENERAL" : dto.category().trim().toUpperCase());
        ticket.setSubject(dto.subject().trim());
        ticket.setDescription(dto.description().trim());
        ticket.setPriority(dto.priority() == null ? "NORMAL" : dto.priority().trim().toUpperCase());
        ticket.setStatus("OPEN");
        return supportTicketRepository.save(ticket);
    }

    @Transactional(readOnly = true)
    public List<SupportTicket> listMySupportTickets(UserPrincipal principal) {
        return supportTicketRepository.findByUserIdOrderByCreatedAtDesc(principal.getUserId());
    }

    @Transactional(readOnly = true)
    public List<SupportTicket> listAllSupportTickets(UUID schoolId) {
        return supportTicketRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional
    public SupportTicket replySupportTicket(UserPrincipal principal, UUID id, SupportReplyDto dto) {
        SupportTicket ticket = supportTicketRepository.findById(id)
                .filter(t -> t.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found"));
        ticket.setAdminReply(dto.reply().trim());
        ticket.setStatus(dto.status() == null ? "RESOLVED" : dto.status().trim().toUpperCase());
        ticket.setResolvedBy(principal.getUserId());
        ticket.setResolvedAt(Instant.now());
        return supportTicketRepository.save(ticket);
    }

    @Transactional
    public StudentPreference getOrCreatePreferences(UserPrincipal principal) {
        return preferenceRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> {
                    StudentPreference pref = new StudentPreference();
                    pref.setUserId(principal.getUserId());
                    return preferenceRepository.save(pref);
                });
    }

    @Transactional
    public StudentPreference updatePreferences(UserPrincipal principal, PreferencesDto dto) {
        StudentPreference pref = getOrCreatePreferences(principal);
        if (dto.theme() != null) pref.setTheme(dto.theme().equalsIgnoreCase("dark") ? "dark" : "light");
        if (dto.emailNotifications() != null) pref.setEmailNotifications(dto.emailNotifications());
        if (dto.smsNotifications() != null) pref.setSmsNotifications(dto.smsNotifications());
        if (dto.examAlerts() != null) pref.setExamAlerts(dto.examAlerts());
        if (dto.assignmentAlerts() != null) pref.setAssignmentAlerts(dto.assignmentAlerts());
        if (dto.feeAlerts() != null) pref.setFeeAlerts(dto.feeAlerts());
        return preferenceRepository.save(pref);
    }

    private StudentContextNames resolveStudentContextNames(Student student) {
        String className = student.getCurrentClassId() == null ? "—" :
                classRepository.findById(student.getCurrentClassId()).map(SchoolClass::getName).orElse("—");
        String sectionName = student.getCurrentSectionId() == null ? "—" :
                sectionRepository.findById(student.getCurrentSectionId()).map(Section::getName).orElse("—");
        String sessionName = student.getCurrentSessionId() == null ? "Current Session" :
                sessionRepository.findById(student.getCurrentSessionId()).map(AcademicSession::getName).orElse("Current Session");
        return new StudentContextNames(className, sectionName, sessionName);
    }

    private Map<UUID, String> subjectMap(UUID schoolId) {
        return subjectRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId).stream()
                .collect(Collectors.toMap(Subject::getId, Subject::getName));
    }

    private Map<UUID, String> teacherNameMap(UUID schoolId) {
        List<Staff> staff = staffRepository.findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId);
        List<UUID> userIds = staff.stream().map(Staff::getUserId).filter(Objects::nonNull).toList();
        Map<UUID, String> users = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));
        return staff.stream().collect(Collectors.toMap(
                Staff::getId,
                s -> s.getUserId() != null ? users.getOrDefault(s.getUserId(), s.getEmployeeCode()) : s.getEmployeeCode()
        ));
    }

    private String resolveCurrentFieldValue(Student st, String field) {
        return switch (field) {
            case "FIRST_NAME" -> st.getFirstName();
            case "LAST_NAME" -> st.getLastName();
            case "DATE_OF_BIRTH" -> String.valueOf(st.getDateOfBirth());
            case "GENDER" -> st.getGender();
            case "BLOOD_GROUP" -> st.getBloodGroup();
            default -> "";
        };
    }

    private record StudentContextNames(String className, String sectionName, String sessionName) {}

    public record UpdatePermittedProfileDto(String phone, @Email String email, String address, String city, String state, String postalCode) {}
    public record ProfileChangeDto(@NotBlank String fieldName, @NotBlank String requestedValue, String reason) {}
    public record ReviewDecisionDto(boolean approved, String remarks) {}
    public record CreateBookRequestDto(@jakarta.validation.constraints.NotNull UUID bookId, String notes) {}
    public record CreateCertificateRequestDto(@NotBlank String certificateType, @NotBlank String purpose, String notes) {}
    public record CreateSupportTicketDto(String category, @NotBlank String subject, @NotBlank String description, String priority) {}
    public record SupportReplyDto(@NotBlank String reply, String status) {}
    public record PreferencesDto(String theme, Boolean emailNotifications, Boolean smsNotifications, Boolean examAlerts, Boolean assignmentAlerts, Boolean feeAlerts) {}

    public record TimetableSlotView(UUID id, String dayOfWeek, int periodNumber, String startTime, String endTime, UUID subjectId, String subjectName, UUID teacherId, String teacherName, String roomNumber) {}
    public record FeeSummaryDto(BigDecimal totalBilled, BigDecimal totalPaid, BigDecimal outstandingBalance, long unpaidInvoicesCount, LocalDate nextDueDate) {}
    public record MessagePreviewView(UUID id, UUID senderId, String senderName, String subject, String body, boolean read, Instant createdAt) {}
    public record StudentDashboardDto(
            LocalDate today,
            Student student,
            String className,
            String sectionName,
            String academicSessionName,
            AttendanceService.StudentAttendanceSummary attendance,
            String todayDayOfWeek,
            List<TimetableSlotView> todayTimetable,
            long pendingHomeworkCount,
            List<AcademicService.StudentHomeworkDto> pendingHomework,
            List<Examination> upcomingExams,
            ExaminationService.ReportCardDto latestResult,
            FeeSummaryDto feeSummary,
            List<Announcement> recentAnnouncements,
            List<SchoolEvent> upcomingEvents,
            long unreadNotificationCount,
            List<MessagePreviewView> recentMessages
    ) {}

    public record StudentProfileResponseDto(
            StudentService.StudentDetailDto detail,
            String className,
            String sectionName,
            String academicSessionName,
            List<StudentProfileChangeRequest> changeRequests
    ) {}

    public record SubjectCardView(UUID subjectId, String code, String name, String subjectType, UUID teacherId, String teacherName, int periodsPerWeek, int maxMarks) {}
    public record SyllabusUnitView(UUID id, UUID subjectId, String subjectName, int unitNumber, String title, String description, LocalDate targetDate, int completionPercent, String status) {}
    public record StudentAcademicsOverviewDto(String className, String sectionName, String academicSessionName, List<SubjectCardView> subjects, List<SyllabusUnitView> syllabus) {}
    public record StudentTransportDto(boolean allocated, TransportRoute route, Vehicle vehicle, TransportStop assignedStop, List<TransportStop> routeStops, boolean realGpsConnected) {}
    public record RecipientOptionDto(UUID id, String fullName, String roleLabel) {}
    public record PhotoDownload(Resource resource, String contentType) {}
}
