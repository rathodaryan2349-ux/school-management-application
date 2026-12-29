package com.school.erp.studentportal;

import com.school.erp.academic.*;
import com.school.erp.attendance.AttendanceRecord;
import com.school.erp.attendance.AttendanceRecordRepository;
import com.school.erp.certificates.Certificate;
import com.school.erp.certificates.CertificateRepository;
import com.school.erp.common.AppConstants;
import com.school.erp.communication.*;
import com.school.erp.examination.ExamMark;
import com.school.erp.examination.ExamMarkRepository;
import com.school.erp.examination.ExaminationRepository;
import com.school.erp.fees.FeeInvoice;
import com.school.erp.fees.FeeInvoiceRepository;
import com.school.erp.fees.Payment;
import com.school.erp.fees.PaymentRepository;
import com.school.erp.library.Book;
import com.school.erp.library.BookIssue;
import com.school.erp.library.BookIssueRepository;
import com.school.erp.library.BookRepository;
import com.school.erp.staff.LeaveRequest;
import com.school.erp.staff.LeaveRequestRepository;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import com.school.erp.transport.StudentTransportAllocation;
import com.school.erp.transport.StudentTransportAllocationRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Component
@Order(2)
public class StudentPortalBootstrapRunner implements CommandLineRunner {

    private static final UUID CLASS_G10_ID = UUID.fromString("70000000-0000-0000-0000-000000000010");
    private static final UUID SECTION_G10A_ID = UUID.fromString("71000000-0000-0000-0000-000000000010");
    private static final UUID SUB_ENG = UUID.fromString("72000000-0000-0000-0000-000000000001");
    private static final UUID SUB_MTH = UUID.fromString("72000000-0000-0000-0000-000000000002");
    private static final UUID SUB_SCI = UUID.fromString("72000000-0000-0000-0000-000000000003");
    private static final UUID SUB_CS = UUID.fromString("72000000-0000-0000-0000-000000000004");
    private static final UUID SUB_SST = UUID.fromString("72000000-0000-0000-0000-000000000005");
    private static final UUID HALF_YEARLY_EXAM_ID = UUID.fromString("94000000-0000-0000-0000-000000000001");
    private static final UUID BOOK_JAVA_ID = UUID.fromString("88000000-0000-0000-0000-000000000001");
    private static final UUID ROUTE_NORTH_ID = UUID.fromString("8a000000-0000-0000-0000-000000000001");
    private static final UUID STOP_HEBBAL_ID = UUID.fromString("8b000000-0000-0000-0000-000000000001");

    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final ClassSubjectRepository classSubjectRepository;
    private final TimetableSlotRepository timetableSlotRepository;
    private final HomeworkRepository homeworkRepository;
    private final HomeworkSubmissionRepository submissionRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final ExaminationRepository examinationRepository;
    private final ExamMarkRepository examMarkRepository;
    private final FeeInvoiceRepository feeInvoiceRepository;
    private final PaymentRepository paymentRepository;
    private final BookRepository bookRepository;
    private final BookIssueRepository bookIssueRepository;
    private final StudentTransportAllocationRepository transportAllocationRepository;
    private final CertificateRepository certificateRepository;
    private final MessageRepository messageRepository;
    private final NotificationRepository notificationRepository;
    private final LeaveRequestRepository leaveRequestRepository;

    public StudentPortalBootstrapRunner(StudentRepository studentRepository,
                                        StaffRepository staffRepository,
                                        UserRepository userRepository,
                                        ClassSubjectRepository classSubjectRepository,
                                        TimetableSlotRepository timetableSlotRepository,
                                        HomeworkRepository homeworkRepository,
                                        HomeworkSubmissionRepository submissionRepository,
                                        AttendanceRecordRepository attendanceRepository,
                                        ExaminationRepository examinationRepository,
                                        ExamMarkRepository examMarkRepository,
                                        FeeInvoiceRepository feeInvoiceRepository,
                                        PaymentRepository paymentRepository,
                                        BookRepository bookRepository,
                                        BookIssueRepository bookIssueRepository,
                                        StudentTransportAllocationRepository transportAllocationRepository,
                                        CertificateRepository certificateRepository,
                                        MessageRepository messageRepository,
                                        NotificationRepository notificationRepository,
                                        LeaveRequestRepository leaveRequestRepository) {
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.classSubjectRepository = classSubjectRepository;
        this.timetableSlotRepository = timetableSlotRepository;
        this.homeworkRepository = homeworkRepository;
        this.submissionRepository = submissionRepository;
        this.attendanceRepository = attendanceRepository;
        this.examinationRepository = examinationRepository;
        this.examMarkRepository = examMarkRepository;
        this.feeInvoiceRepository = feeInvoiceRepository;
        this.paymentRepository = paymentRepository;
        this.bookRepository = bookRepository;
        this.bookIssueRepository = bookIssueRepository;
        this.transportAllocationRepository = transportAllocationRepository;
        this.certificateRepository = certificateRepository;
        this.messageRepository = messageRepository;
        this.notificationRepository = notificationRepository;
        this.leaveRequestRepository = leaveRequestRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        Student student = studentRepository.findBySchoolIdAndAdmissionNumberAndDeletedAtIsNull(schoolId, "AIA-2026-001")
                .orElse(null);
        if (student == null || student.getUserId() == null) {
            return;
        }
        Staff teacher = staffRepository.findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId).stream().findFirst().orElse(null);
        User teacherUser = teacher != null && teacher.getUserId() != null ? userRepository.findById(teacher.getUserId()).orElse(null) : null;

        if (student.getBloodGroup() == null || student.getAddress() == null) {
            if (student.getBloodGroup() == null) student.setBloodGroup("O+");
            if (student.getAddress() == null) student.setAddress("48 Palm Meadows Enclave, Airport Road");
            if (student.getCity() == null) student.setCity("Bengaluru");
            if (student.getState() == null) student.setState("Karnataka");
            if (student.getPostalCode() == null) student.setPostalCode("560066");
            studentRepository.save(student);
        }

        // Ensure all 5 Grade 10 subjects are mapped cleanly
        if (classSubjectRepository.findBySchoolIdAndClassId(schoolId, CLASS_G10_ID).size() < 2) {
            for (UUID subId : List.of(SUB_ENG, SUB_MTH, SUB_SCI, SUB_CS, SUB_SST)) {
                boolean exists = classSubjectRepository.findBySchoolIdAndClassId(schoolId, CLASS_G10_ID).stream()
                        .anyMatch(cs -> subId.equals(cs.getSubjectId()));
                if (!exists) {
                    ClassSubject cs = new ClassSubject();
                    cs.setSchoolId(schoolId);
                    cs.setSessionId(AppConstants.DEFAULT_SESSION_ID);
                    cs.setClassId(CLASS_G10_ID);
                    cs.setSectionId(SECTION_G10A_ID);
                    cs.setSubjectId(subId);
                    cs.setTeacherId(teacher != null ? teacher.getId() : null);
                    cs.setPeriodsPerWeek(5);
                    classSubjectRepository.save(cs);
                }
            }
        }

        if (teacher != null) {
            List<TimetableSlot> slots = timetableSlotRepository.findBySchoolIdAndClassIdOrderByDayOfWeekAscPeriodNumberAsc(schoolId, CLASS_G10_ID);
            slots.stream().filter(s -> s.getTeacherId() == null).forEach(s -> {
                s.setTeacherId(teacher.getId());
                timetableSlotRepository.save(s);
            });
        }

        // Seed Homework & Graded Submission for Grade 10A when empty
        if (teacher != null && homeworkRepository.findBySchoolIdAndClassIdOrderByDueDateDesc(schoolId, CLASS_G10_ID).isEmpty()) {
            Homework hw1 = new Homework();
            hw1.setSchoolId(schoolId);
            hw1.setSessionId(AppConstants.DEFAULT_SESSION_ID);
            hw1.setClassId(CLASS_G10_ID);
            hw1.setSectionId(SECTION_G10A_ID);
            hw1.setSubjectId(SUB_MTH);
            hw1.setTeacherId(teacher.getId());
            hw1.setTitle("Trigonometric Identities Problem Set");
            hw1.setDescription("Solve exercises 8.3 questions 1 through 10 showing complete algebraic verification steps. Upload neat PDF or clear photo scan.");
            hw1.setAssignedDate(LocalDate.now().minusDays(2));
            hw1.setDueDate(LocalDate.now().plusDays(4));
            hw1.setMaxScore(BigDecimal.valueOf(20));
            homeworkRepository.save(hw1);

            Homework hw2 = new Homework();
            hw2.setSchoolId(schoolId);
            hw2.setSessionId(AppConstants.DEFAULT_SESSION_ID);
            hw2.setClassId(CLASS_G10_ID);
            hw2.setSectionId(SECTION_G10A_ID);
            hw2.setSubjectId(SUB_CS);
            hw2.setTeacherId(teacher.getId());
            hw2.setTitle("Relational SQL Queries & ER Diagram Lab");
            hw2.setDescription("Design an ER schema for a Library Circulation System and submit 5 SELECT JOIN queries as PDF or DOCX.");
            hw2.setAssignedDate(LocalDate.now().minusDays(1));
            hw2.setDueDate(LocalDate.now().plusDays(6));
            hw2.setMaxScore(BigDecimal.valueOf(25));
            homeworkRepository.save(hw2);

            Homework hw3 = new Homework();
            hw3.setSchoolId(schoolId);
            hw3.setSessionId(AppConstants.DEFAULT_SESSION_ID);
            hw3.setClassId(CLASS_G10_ID);
            hw3.setSectionId(SECTION_G10A_ID);
            hw3.setSubjectId(SUB_SCI);
            hw3.setTeacherId(teacher.getId());
            hw3.setTitle("Concave Mirror Focal Length Lab Worksheet");
            hw3.setDescription("Record U-V readings from optics bench demonstration and plot 1/u vs 1/v graph.");
            hw3.setAssignedDate(LocalDate.now().minusDays(12));
            hw3.setDueDate(LocalDate.now().minusDays(5));
            hw3.setMaxScore(BigDecimal.valueOf(10));
            Homework savedHw3 = homeworkRepository.save(hw3);

            HomeworkSubmission sub3 = new HomeworkSubmission();
            sub3.setHomeworkId(savedHw3.getId());
            sub3.setStudentId(student.getId());
            sub3.setSubmissionText("Focal length calculated across 5 trials with mean f = 14.8 cm.");
            sub3.setScore(BigDecimal.valueOf(9.5));
            sub3.setTeacherFeedback("Excellent experimental accuracy and clear ray diagrams.");
            sub3.setStatus("CHECKED");
            sub3.setCheckedBy(teacher.getId());
            sub3.setCheckedAt(Instant.now().minusSeconds(172800));
            submissionRepository.save(sub3);
        }

        // Seed 16 Days of Recent Student Attendance
        if (attendanceRepository.findByStudentIdOrderByAttendanceDateDesc(student.getId()).isEmpty()) {
            String[] pattern = {"PRESENT", "PRESENT", "PRESENT", "LATE", "PRESENT", "PRESENT", "ABSENT", "PRESENT",
                    "PRESENT", "PRESENT", "LEAVE", "PRESENT", "PRESENT", "PRESENT", "PRESENT", "PRESENT"};
            LocalDate cursor = LocalDate.now().minusDays(22);
            int idx = 0;
            while (idx < pattern.length) {
                cursor = cursor.plusDays(1);
                if (cursor.getDayOfWeek().getValue() == 7) continue;
                AttendanceRecord rec = new AttendanceRecord();
                rec.setSchoolId(schoolId);
                rec.setSessionId(AppConstants.DEFAULT_SESSION_ID);
                rec.setStudentId(student.getId());
                rec.setClassId(CLASS_G10_ID);
                rec.setSectionId(SECTION_G10A_ID);
                rec.setAttendanceDate(cursor);
                rec.setStatus(pattern[idx]);
                rec.setRemarks("LATE".equals(pattern[idx]) ? "Morning bus traffic delay" : ("LEAVE".equals(pattern[idx]) ? "Approved medical rest" : "Regular attendance"));
                rec.setSource("MANUAL");
                attendanceRepository.save(rec);
                idx++;
            }
        }

        // Seed Published Term 1 Exam Marks
        if (examinationRepository.findById(HALF_YEARLY_EXAM_ID).isPresent()
                && examMarkRepository.findByExaminationIdAndStudentId(HALF_YEARLY_EXAM_ID, student.getId()).isEmpty()) {
            Object[][] rows = {
                    {SUB_ENG, 74, 0, 18, "A1", "Strong analytical writing"},
                    {SUB_MTH, 76, 0, 19, "A1", "Consistent problem solving"},
                    {SUB_SCI, 68, 18, 9, "A1", "Commendable lab practicum"},
                    {SUB_CS, 67, 19, 9, "A1", "Clean algorithmic logic"},
                    {SUB_SST, 71, 0, 17, "A2", "Good historical analysis"}
            };
            for (Object[] r : rows) {
                ExamMark m = new ExamMark();
                m.setSchoolId(schoolId);
                m.setExaminationId(HALF_YEARLY_EXAM_ID);
                m.setStudentId(student.getId());
                m.setSubjectId((UUID) r[0]);
                m.setTheoryMarks(BigDecimal.valueOf((Integer) r[1]));
                m.setPracticalMarks(BigDecimal.valueOf((Integer) r[2]));
                m.setInternalMarks(BigDecimal.valueOf((Integer) r[3]));
                m.setTotalMarks(m.getTheoryMarks().add(m.getPracticalMarks()).add(m.getInternalMarks()));
                m.setMaxMarks(BigDecimal.valueOf(100));
                m.setGrade((String) r[4]);
                m.setVerified(true);
                m.setRemarks((String) r[5]);
                examMarkRepository.save(m);
            }
        }

        // Seed Fee Invoices & Verified Receipt (upcoming dueDate in +15 days so due-date alert tests remain isolated)
        if (feeInvoiceRepository.findByStudentIdOrderByIssueDateDesc(student.getId()).isEmpty()) {
            FeeInvoice paidInv = new FeeInvoice();
            paidInv.setSchoolId(schoolId);
            paidInv.setSessionId(AppConstants.DEFAULT_SESSION_ID);
            paidInv.setStudentId(student.getId());
            paidInv.setInvoiceNumber("INV-2026-Q1");
            paidInv.setBillingPeriod("Quarter 1 (Apr - Jun 2026)");
            paidInv.setIssueDate(LocalDate.now().minusDays(90));
            paidInv.setDueDate(LocalDate.now().minusDays(75));
            paidInv.setSubtotalAmount(BigDecimal.valueOf(18000));
            paidInv.setTotalAmount(BigDecimal.valueOf(18000));
            paidInv.setPaidAmount(BigDecimal.valueOf(18000));
            paidInv.setStatus("PAID");
            FeeInvoice savedPaid = feeInvoiceRepository.save(paidInv);

            Payment pay = new Payment();
            pay.setSchoolId(schoolId);
            pay.setInvoiceId(savedPaid.getId());
            pay.setStudentId(student.getId());
            pay.setReceiptNumber("RCP-2026-001");
            pay.setAmount(BigDecimal.valueOf(18000));
            pay.setPaymentMethod("UPI");
            pay.setTransactionReference("UPI-AIA-900142");
            pay.setStatus("SUCCESS");
            pay.setPaidAt(Instant.now().minusSeconds(6480000));
            pay.setRemarks("Q1 Tuition Fee Settled");
            paymentRepository.save(pay);

            FeeInvoice dueInv = new FeeInvoice();
            dueInv.setSchoolId(schoolId);
            dueInv.setSessionId(AppConstants.DEFAULT_SESSION_ID);
            dueInv.setStudentId(student.getId());
            dueInv.setInvoiceNumber("INV-2026-Q3");
            dueInv.setBillingPeriod("Quarter 3 Tuition & Lab Fee");
            dueInv.setIssueDate(LocalDate.now());
            dueInv.setDueDate(LocalDate.now().plusDays(15));
            dueInv.setSubtotalAmount(BigDecimal.valueOf(21500));
            dueInv.setTotalAmount(BigDecimal.valueOf(21500));
            dueInv.setPaidAmount(BigDecimal.ZERO);
            dueInv.setStatus("UNPAID");
            feeInvoiceRepository.save(dueInv);
        }

        // Seed 1 Active Library Book Issue
        if (bookIssueRepository.findByBorrowerUserIdOrderByCreatedAtDesc(student.getUserId()).isEmpty()) {
            Book javaBook = bookRepository.findById(BOOK_JAVA_ID).orElse(null);
            if (javaBook != null && javaBook.getAvailableCopies() > 0) {
                BookIssue issue = new BookIssue();
                issue.setSchoolId(schoolId);
                issue.setBookId(javaBook.getId());
                issue.setBorrowerUserId(student.getUserId());
                issue.setIssueDate(LocalDate.now().minusDays(5));
                issue.setDueDate(LocalDate.now().plusDays(9));
                issue.setStatus("ISSUED");
                bookIssueRepository.save(issue);
                javaBook.setAvailableCopies(javaBook.getAvailableCopies() - 1);
                bookRepository.save(javaBook);
            }
        }

        // Seed Transport Allocation
        if (transportAllocationRepository.findByStudentIdAndActiveTrue(student.getId()).isEmpty()) {
            StudentTransportAllocation alloc = new StudentTransportAllocation();
            alloc.setSchoolId(schoolId);
            alloc.setStudentId(student.getId());
            alloc.setRouteId(ROUTE_NORTH_ID);
            alloc.setStopId(STOP_HEBBAL_ID);
            alloc.setActive(true);
            transportAllocationRepository.save(alloc);
        }

        // Seed 1 Issued Certificate
        if (certificateRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).isEmpty()) {
            Certificate cert = new Certificate();
            cert.setSchoolId(schoolId);
            cert.setStudentId(student.getId());
            cert.setCertificateNumber("CERT-AIA-2026-01");
            cert.setCertificateType("BONAFIDE");
            cert.setVerificationCode("VRF-AURELIA-2026");
            cert.setIssueDate(LocalDate.now().minusDays(30));
            cert.setPurpose("Passport / Scholarship Documentation");
            cert.setStatus("ISSUED");
            certificateRepository.save(cert);
        }

        // Seed Sample Teacher Message & Categorized Notifications
        if (teacherUser != null && messageRepository.findInboxAndSent(student.getUserId()).isEmpty()) {
            Message msg = new Message();
            msg.setSchoolId(schoolId);
            msg.setSenderId(teacherUser.getId());
            msg.setRecipientId(student.getUserId());
            msg.setSubject("Mathematics Revision Session Schedule");
            msg.setBody("Hello Aarav, please review the Trigonometric Identities compendium uploaded in Study Materials before Friday's problem-solving workshop.");
            msg.setRead(false);
            messageRepository.save(msg);
        }

        if (notificationRepository.findByUserIdOrderByCreatedAtDesc(student.getUserId()).isEmpty()) {
            Notification n1 = new Notification();
            n1.setSchoolId(schoolId);
            n1.setUserId(student.getUserId());
            n1.setChannel("IN_APP");
            n1.setTitle("New Assignment: Trigonometric Identities Problem Set");
            n1.setMessage("Mathematics assignment published by Arjun Patel. Due in 4 days.");
            n1.setLinkUrl("/student/homework");
            notificationRepository.save(n1);

            Notification n2 = new Notification();
            n2.setSchoolId(schoolId);
            n2.setUserId(student.getUserId());
            n2.setChannel("IN_APP");
            n2.setTitle("Published Result: Half-Yearly Term Assessment 2026");
            n2.setMessage("Your official report card and subject marksheet are now available.");
            n2.setLinkUrl("/student/results");
            notificationRepository.save(n2);

            Notification n3 = new Notification();
            n3.setSchoolId(schoolId);
            n3.setUserId(student.getUserId());
            n3.setChannel("IN_APP");
            n3.setTitle("Fee Due Reminder: Quarter 3 Tuition & Lab Fee");
            n3.setMessage("Invoice INV-2026-Q3 is due within 15 days. View details in Fees & Payments.");
            n3.setLinkUrl("/student/fees");
            notificationRepository.save(n3);
        }

        if (leaveRequestRepository.findByRequesterUserIdOrderByCreatedAtDesc(student.getUserId()).isEmpty()) {
            LeaveRequest lr = new LeaveRequest();
            lr.setSchoolId(schoolId);
            lr.setRequesterUserId(student.getUserId());
            lr.setStudentId(student.getId());
            lr.setLeaveType("MEDICAL");
            lr.setStartDate(LocalDate.now().minusDays(10));
            lr.setEndDate(LocalDate.now().minusDays(10));
            lr.setReason("Seasonal viral fever consultation");
            lr.setStatus("APPROVED");
            lr.setReviewRemarks("Approved with guardian confirmation");
            leaveRequestRepository.save(lr);
        }
    }
}
