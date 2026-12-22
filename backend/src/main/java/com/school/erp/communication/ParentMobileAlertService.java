package com.school.erp.communication;

import com.school.erp.events.SchoolEvent;
import com.school.erp.events.SchoolEventRepository;
import com.school.erp.fees.FeeInvoice;
import com.school.erp.fees.FeeInvoiceRepository;
import com.school.erp.school.School;
import com.school.erp.school.SchoolRepository;
import com.school.erp.student.Guardian;
import com.school.erp.student.GuardianRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentGuardian;
import com.school.erp.student.StudentGuardianRepository;
import com.school.erp.student.StudentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class ParentMobileAlertService {

    private static final Logger log = LoggerFactory.getLogger(ParentMobileAlertService.class);
    private static final List<String> DUE_STATUSES = List.of("UNPAID", "PARTIAL");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final SchoolRepository schoolRepository;
    private final FeeInvoiceRepository invoiceRepository;
    private final StudentRepository studentRepository;
    private final StudentGuardianRepository studentGuardianRepository;
    private final GuardianRepository guardianRepository;
    private final SchoolEventRepository eventRepository;
    private final ParentMobileMessageRepository mobileMessageRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationDispatchService dispatchService;

    public ParentMobileAlertService(SchoolRepository schoolRepository,
                                    FeeInvoiceRepository invoiceRepository,
                                    StudentRepository studentRepository,
                                    StudentGuardianRepository studentGuardianRepository,
                                    GuardianRepository guardianRepository,
                                    SchoolEventRepository eventRepository,
                                    ParentMobileMessageRepository mobileMessageRepository,
                                    NotificationRepository notificationRepository,
                                    NotificationDispatchService dispatchService) {
        this.schoolRepository = schoolRepository;
        this.invoiceRepository = invoiceRepository;
        this.studentRepository = studentRepository;
        this.studentGuardianRepository = studentGuardianRepository;
        this.guardianRepository = guardianRepository;
        this.eventRepository = eventRepository;
        this.mobileMessageRepository = mobileMessageRepository;
        this.notificationRepository = notificationRepository;
        this.dispatchService = dispatchService;
    }

    /**
     * Runs daily at 08:00 AM and also every 5 minutes to catch newly due invoices or same-day holidays
     * without duplicating already-dispatched messages (guaranteed by unique reference_key).
     */
    @Scheduled(cron = "0 0 8 * * *")
    @Transactional
    public void runDailyMorningParentAlerts() {
        runAllSchoolsAutomatedChecks();
    }

    @Scheduled(fixedDelay = 300000, initialDelay = 45000)
    @Transactional
    public void runPeriodicDueAndHolidayCheck() {
        runAllSchoolsAutomatedChecks();
    }

    @Transactional
    public void runAllSchoolsAutomatedChecks() {
        List<School> schools = schoolRepository.findAll();
        for (School school : schools) {
            try {
                sendFeeDueRemindersForSchool(school.getId());
                sendTodaysHolidayMessagesForSchool(school.getId());
            } catch (Exception ex) {
                log.warn("Automated parent alert run failed for school {}: {}", school.getId(), ex.getMessage());
            }
        }
    }

    @Transactional
    public List<ParentMobileMessage> sendFeeDueRemindersForSchool(UUID schoolId) {
        LocalDate today = LocalDate.now();
        List<FeeInvoice> openInvoices = invoiceRepository.findBySchoolIdAndStatusInOrderByDueDateAsc(schoolId, DUE_STATUSES);
        List<ParentMobileMessage> dispatched = new ArrayList<>();
        for (FeeInvoice invoice : openInvoices) {
            if (invoice.getDueDate() != null && !invoice.getDueDate().isAfter(today)) {
                dispatched.addAll(sendFeeDueReminderForInvoice(invoice));
            }
        }
        return dispatched;
    }

    @Transactional
    public List<ParentMobileMessage> sendFeeDueReminderForInvoice(FeeInvoice invoice) {
        if (invoice == null || "PAID".equalsIgnoreCase(invoice.getStatus())) {
            return List.of();
        }
        LocalDate today = LocalDate.now();
        if (invoice.getDueDate() == null || invoice.getDueDate().isAfter(today)) {
            return List.of();
        }
        BigDecimal remaining = invoice.getTotalAmount().subtract(invoice.getPaidAmount());
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            return List.of();
        }

        Student student = studentRepository.findById(invoice.getStudentId()).orElse(null);
        if (student == null || student.getDeletedAt() != null) {
            return List.of();
        }
        String studentName = (student.getFirstName() + " " + (student.getLastName() != null ? student.getLastName() : "")).trim();
        String schoolName = schoolRepository.findById(invoice.getSchoolId()).map(School::getName).orElse("School");

        List<StudentGuardian> links = studentGuardianRepository.findByStudentId(student.getId());
        List<ParentMobileMessage> sent = new ArrayList<>();

        if (!links.isEmpty()) {
            for (StudentGuardian link : links) {
                Guardian guardian = guardianRepository.findById(link.getGuardianId())
                        .filter(g -> g.getDeletedAt() == null)
                        .orElse(null);
                if (guardian == null || guardian.getPhone() == null || guardian.getPhone().isBlank()) {
                    continue;
                }
                String refKey = "FEE_DUE:" + invoice.getId() + ":" + guardian.getId();
                if (mobileMessageRepository.existsByReferenceKey(refKey)) {
                    continue;
                }
                String body = String.format(
                        "Dear %s, fee reminder from %s: Invoice %s (%s) for %s of Rs. %s is due on %s. Please clear dues via Parent Portal or accounts desk.",
                        guardian.getFullName(),
                        schoolName,
                        invoice.getInvoiceNumber(),
                        invoice.getBillingPeriod(),
                        studentName,
                        remaining.stripTrailingZeros().toPlainString(),
                        invoice.getDueDate().format(DATE_FMT)
                );
                ParentMobileMessage saved = dispatchAndPersist(
                        invoice.getSchoolId(),
                        guardian.getId(),
                        student.getId(),
                        guardian.getUserId(),
                        guardian.getEmail(),
                        guardian.getFullName(),
                        guardian.getPhone(),
                        "FEE_DUE_REMINDER",
                        "Fee Due Reminder: " + invoice.getInvoiceNumber(),
                        refKey,
                        body,
                        "/erp/fees"
                );
                sent.add(saved);
            }
        } else if (student.getPhone() != null && !student.getPhone().isBlank()) {
            String refKey = "FEE_DUE:" + invoice.getId() + ":STUDENT_PHONE";
            if (!mobileMessageRepository.existsByReferenceKey(refKey)) {
                String body = String.format(
                        "Dear Parent/Guardian of %s, fee reminder from %s: Invoice %s (%s) of Rs. %s is due on %s. Please pay via Parent Portal or accounts desk.",
                        studentName,
                        schoolName,
                        invoice.getInvoiceNumber(),
                        invoice.getBillingPeriod(),
                        remaining.stripTrailingZeros().toPlainString(),
                        invoice.getDueDate().format(DATE_FMT)
                );
                ParentMobileMessage saved = dispatchAndPersist(
                        invoice.getSchoolId(),
                        null,
                        student.getId(),
                        student.getUserId(),
                        student.getEmail(),
                        "Parent of " + studentName,
                        student.getPhone(),
                        "FEE_DUE_REMINDER",
                        "Fee Due Reminder: " + invoice.getInvoiceNumber(),
                        refKey,
                        body,
                        "/erp/fees"
                );
                sent.add(saved);
            }
        }
        return sent;
    }

    @Transactional
    public List<ParentMobileMessage> sendTodaysHolidayMessagesForSchool(UUID schoolId) {
        LocalDate today = LocalDate.now();
        List<SchoolEvent> events = eventRepository.findBySchoolIdOrderByStartDatetimeAsc(schoolId);
        List<ParentMobileMessage> dispatched = new ArrayList<>();
        for (SchoolEvent ev : events) {
            if (!"HOLIDAY".equalsIgnoreCase(ev.getEventType())) {
                continue;
            }
            LocalDate eventDate = ev.getStartDatetime().atZone(ZoneId.systemDefault()).toLocalDate();
            if (eventDate.equals(today)) {
                dispatched.addAll(sendHolidayMessagesForEvent(ev, "ON_DAY"));
            }
        }
        return dispatched;
    }

    @Transactional
    public List<ParentMobileMessage> sendHolidayMessagesForEvent(SchoolEvent event, String phase) {
        if (event == null || !"HOLIDAY".equalsIgnoreCase(event.getEventType())) {
            return List.of();
        }
        String schoolName = schoolRepository.findById(event.getSchoolId()).map(School::getName).orElse("School");
        LocalDate holidayDate = event.getStartDatetime().atZone(ZoneId.systemDefault()).toLocalDate();
        String dateLabel = holidayDate.format(DATE_FMT);
        String extraNote = (event.getDescription() != null && !event.getDescription().isBlank())
                ? " " + event.getDescription().trim()
                : "";

        List<Guardian> guardians = guardianRepository.findBySchoolIdAndDeletedAtIsNullOrderByFullNameAsc(event.getSchoolId());
        Set<String> seenPhones = new HashSet<>();
        List<ParentMobileMessage> sent = new ArrayList<>();

        for (Guardian guardian : guardians) {
            if (guardian.getPhone() == null || guardian.getPhone().isBlank()) {
                continue;
            }
            String normalizedPhone = guardian.getPhone().trim();
            if (!seenPhones.add(normalizedPhone)) {
                continue;
            }
            String refKey = "HOLIDAY:" + event.getId() + ":" + phase + ":" + guardian.getId();
            if (mobileMessageRepository.existsByReferenceKey(refKey)) {
                continue;
            }
            String personalBody = String.format(
                    "Dear %s, %s personally informs you that %s is a school holiday on %s.%s Warm regards, %s.",
                    guardian.getFullName(),
                    schoolName,
                    event.getTitle(),
                    dateLabel,
                    extraNote,
                    schoolName
            );
            ParentMobileMessage saved = dispatchAndPersist(
                    event.getSchoolId(),
                    guardian.getId(),
                    null,
                    guardian.getUserId(),
                    guardian.getEmail(),
                    guardian.getFullName(),
                    normalizedPhone,
                    "HOLIDAY_NOTICE",
                    "Holiday Notice: " + event.getTitle(),
                    refKey,
                    personalBody,
                    "/erp/communication"
            );
            sent.add(saved);
        }
        return sent;
    }

    @Transactional(readOnly = true)
    public List<ParentMobileMessage> listMessagesForSchool(UUID schoolId) {
        return mobileMessageRepository.findTop100BySchoolIdOrderBySentAtDesc(schoolId);
    }

    @Transactional(readOnly = true)
    public List<ParentMobileMessage> listMessagesForGuardianUser(UUID userId) {
        return guardianRepository.findByUserIdAndDeletedAtIsNull(userId)
                .map(g -> mobileMessageRepository.findTop50ByGuardianIdOrderBySentAtDesc(g.getId()))
                .orElse(List.of());
    }

    private ParentMobileMessage dispatchAndPersist(UUID schoolId,
                                                     UUID guardianId,
                                                     UUID studentId,
                                                     UUID userId,
                                                     String email,
                                                     String parentName,
                                                     String mobileNumber,
                                                     String messageType,
                                                     String notificationTitle,
                                                     String referenceKey,
                                                     String body,
                                                     String linkUrl) {
        NotificationDispatchService.MobileDispatchResult result = dispatchService.sendMobileMessage(mobileNumber, body);

        ParentMobileMessage logEntry = new ParentMobileMessage();
        logEntry.setSchoolId(schoolId);
        logEntry.setGuardianId(guardianId);
        logEntry.setStudentId(studentId);
        logEntry.setParentName(parentName);
        logEntry.setMobileNumber(mobileNumber);
        logEntry.setMessageType(messageType);
        logEntry.setReferenceKey(referenceKey);
        logEntry.setChannel(result.channel());
        logEntry.setMessageBody(body);
        logEntry.setDeliveryStatus(result.status());
        logEntry.setProviderDetail(result.detail());
        ParentMobileMessage saved = mobileMessageRepository.save(logEntry);

        if (userId != null) {
            Notification n = new Notification();
            n.setSchoolId(schoolId);
            n.setUserId(userId);
            n.setChannel("IN_APP");
            n.setTitle(notificationTitle);
            n.setMessage(body);
            n.setLinkUrl(linkUrl);
            n.setDeliveryStatus(result.status());
            notificationRepository.save(n);
        }
        if (email != null && !email.isBlank()) {
            dispatchService.sendEmailIfConfigured(email, notificationTitle, body);
        }
        return saved;
    }
}
