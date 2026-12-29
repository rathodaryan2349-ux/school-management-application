package com.school.erp.teacherportal;

import com.school.erp.common.AppConstants;
import com.school.erp.communication.Notification;
import com.school.erp.communication.NotificationRepository;
import com.school.erp.payroll.*;
import com.school.erp.school.SchoolService;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Component
@Order(3)
public class TeacherPortalBootstrapRunner implements CommandLineRunner {

    private static final UUID CLASS_G10_ID = UUID.fromString("70000000-0000-0000-0000-000000000010");
    private static final UUID SUB_MTH = UUID.fromString("72000000-0000-0000-0000-000000000002");

    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final SalaryStructureRepository salaryStructureRepository;
    private final PayrollRunRepository payrollRunRepository;
    private final PayrollItemRepository payrollItemRepository;
    private final LessonPlanRepository lessonPlanRepository;
    private final NotificationRepository notificationRepository;
    private final SchoolService schoolService;

    public TeacherPortalBootstrapRunner(StaffRepository staffRepository,
                                        UserRepository userRepository,
                                        SalaryStructureRepository salaryStructureRepository,
                                        PayrollRunRepository payrollRunRepository,
                                        PayrollItemRepository payrollItemRepository,
                                        LessonPlanRepository lessonPlanRepository,
                                        NotificationRepository notificationRepository,
                                        SchoolService schoolService) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.salaryStructureRepository = salaryStructureRepository;
        this.payrollRunRepository = payrollRunRepository;
        this.payrollItemRepository = payrollItemRepository;
        this.lessonPlanRepository = lessonPlanRepository;
        this.notificationRepository = notificationRepository;
        this.schoolService = schoolService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        User teacherUser = userRepository.findBySchoolIdAndUsernameIgnoreCaseAndDeletedAtIsNull(schoolId, "teacher1").orElse(null);
        if (teacherUser == null) return;

        Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(teacherUser.getId()).orElse(null);
        if (teacher == null) return;

        // Seed Salary Structure for teacher1
        SalaryStructure ss = salaryStructureRepository.findByStaffId(teacher.getId()).orElseGet(() -> {
            SalaryStructure created = new SalaryStructure();
            created.setSchoolId(schoolId);
            created.setStaffId(teacher.getId());
            created.setBasicSalary(BigDecimal.valueOf(62000));
            created.setHraAllowance(BigDecimal.valueOf(15000));
            created.setTransportAllowance(BigDecimal.valueOf(4000));
            created.setOtherAllowances(BigDecimal.valueOf(3500));
            created.setPfDeduction(BigDecimal.valueOf(6500));
            created.setTaxDeduction(BigDecimal.valueOf(4200));
            created.setOtherDeductions(BigDecimal.valueOf(300));
            created.setBankAccountMasked("XXXX-XXXX-4821");
            created.setEffectiveFrom(LocalDate.of(2025, 4, 1));
            return salaryStructureRepository.save(created);
        });

        // Seed 2 past-month payslips (never touch current month so tests/HR runs stay unblocked)
        if (payrollItemRepository.findByStaffId(teacher.getId()).isEmpty()) {
            LocalDate now = LocalDate.now();
            seedPastPayslip(schoolId, teacher, ss, now.minusMonths(2), teacherUser.getId());
            seedPastPayslip(schoolId, teacher, ss, now.minusMonths(1), teacherUser.getId());
        }

        // Seed realistic lesson plans for Grade 10 Mathematics
        if (lessonPlanRepository.findBySchoolIdAndTeacherIdOrderByPlannedDateDesc(schoolId, teacher.getId()).isEmpty()) {
            UUID sessionId = schoolService.getCurrentSession(schoolId).getId();

            LessonPlan lp1 = new LessonPlan();
            lp1.setSchoolId(schoolId);
            lp1.setSessionId(sessionId);
            lp1.setClassId(CLASS_G10_ID);
            lp1.setSubjectId(SUB_MTH);
            lp1.setTeacherId(teacher.getId());
            lp1.setChapterName("Chapter 8: Introduction to Trigonometry");
            lp1.setTopic("Trigonometric Identities & Standard Angle Proofs");
            lp1.setLearningObjectives("Derive sin^2(A)+cos^2(A)=1 and apply reciprocal identities to solve multi-step proofs.");
            lp1.setTeachingMethodology("Interactive smart-board geometric visualization followed by paired problem solving.");
            lp1.setRequiredResources("Graph grid handouts, Trigonometric Identity Summary PDF, scientific unit circle chart");
            lp1.setPlannedDate(LocalDate.now());
            lp1.setPlanScope("DAILY");
            lp1.setStatus("IN_PROGRESS");
            lp1.setTeacherNotes("Emphasize domain restrictions before Friday lab assessment.");
            lessonPlanRepository.save(lp1);

            LessonPlan lp2 = new LessonPlan();
            lp2.setSchoolId(schoolId);
            lp2.setSessionId(sessionId);
            lp2.setClassId(CLASS_G10_ID);
            lp2.setSubjectId(SUB_MTH);
            lp2.setTeacherId(teacher.getId());
            lp2.setChapterName("Chapter 4: Quadratic Equations");
            lp2.setTopic("Discriminant Analysis & Real-World Modelling");
            lp2.setLearningObjectives("Determine nature of roots using D = b^2 - 4ac and formulate word-problem quadratics.");
            lp2.setTeachingMethodology("Case-study inquiry + formative 10-minute exit ticket.");
            lp2.setRequiredResources("NCERT Exemplar Worksheet Set B");
            lp2.setPlannedDate(LocalDate.now().minusDays(4));
            lp2.setPlanScope("WEEKLY");
            lp2.setStatus("COMPLETED");
            lp2.setTeacherNotes("All Grade 10 learners completed exit quiz above 80% threshold.");
            lessonPlanRepository.save(lp2);

            LessonPlan lp3 = new LessonPlan();
            lp3.setSchoolId(schoolId);
            lp3.setSessionId(sessionId);
            lp3.setClassId(CLASS_G10_ID);
            lp3.setSubjectId(SUB_MTH);
            lp3.setTeacherId(teacher.getId());
            lp3.setChapterName("Chapter 7: Coordinate Geometry");
            lp3.setTopic("Distance Formula, Section Formula & Collinearity");
            lp3.setLearningObjectives("Compute lengths and ratios on Cartesian plane accurately.");
            lp3.setTeachingMethodology("Constructivist Cartesian plotting lab exercise.");
            lp3.setRequiredResources("Coordinate graph pads & geometry kit");
            lp3.setPlannedDate(LocalDate.now().plusDays(5));
            lp3.setPlanScope("MONTHLY");
            lp3.setStatus("PLANNED");
            lp3.setTeacherNotes("Prepare rubric for practical coordinate plotting quiz.");
            lessonPlanRepository.save(lp3);
        }

        // Seed Teacher Notifications
        if (notificationRepository.findByUserIdOrderByCreatedAtDesc(teacherUser.getId()).isEmpty()) {
            Notification n1 = new Notification();
            n1.setSchoolId(schoolId);
            n1.setUserId(teacherUser.getId());
            n1.setChannel("IN_APP");
            n1.setTitle("Assignment Evaluation Queue Ready");
            n1.setMessage("Review incoming Grade 10 student submissions in Assignment Evaluation.");
            n1.setLinkUrl("/teacher/evaluations");
            notificationRepository.save(n1);

            Notification n2 = new Notification();
            n2.setSchoolId(schoolId);
            n2.setUserId(teacherUser.getId());
            n2.setChannel("IN_APP");
            n2.setTitle("Daily Attendance Reminder");
            n2.setMessage("Submit morning roll call for Grade 10 Section A in Attendance Management.");
            n2.setLinkUrl("/teacher/attendance");
            notificationRepository.save(n2);
        }
    }

    private void seedPastPayslip(UUID schoolId, Staff teacher, SalaryStructure ss, LocalDate targetDate, UUID processedBy) {
        int month = targetDate.getMonthValue();
        int year = targetDate.getYear();
        PayrollRun run = payrollRunRepository.findBySchoolIdAndPayMonthAndPayYear(schoolId, month, year)
                .orElseGet(() -> {
                    PayrollRun pr = new PayrollRun();
                    pr.setSchoolId(schoolId);
                    pr.setPayMonth(month);
                    pr.setPayYear(year);
                    pr.setStatus("PROCESSED");
                    pr.setTotalGross(BigDecimal.valueOf(84500));
                    pr.setTotalDeductions(BigDecimal.valueOf(11000));
                    pr.setTotalNet(BigDecimal.valueOf(73500));
                    pr.setProcessedBy(processedBy);
                    pr.setProcessedAt(Instant.now().minusSeconds(86400L * 15));
                    return payrollRunRepository.save(pr);
                });

        BigDecimal allowances = ss.getHraAllowance().add(ss.getTransportAllowance()).add(ss.getOtherAllowances());
        BigDecimal gross = ss.getBasicSalary().add(allowances);
        BigDecimal deductions = ss.getPfDeduction().add(ss.getTaxDeduction()).add(ss.getOtherDeductions());
        BigDecimal net = gross.subtract(deductions).max(BigDecimal.ZERO);

        PayrollItem item = new PayrollItem();
        item.setPayrollRunId(run.getId());
        item.setStaffId(teacher.getId());
        item.setGrossSalary(gross);
        item.setTotalAllowances(allowances);
        item.setTotalDeductions(deductions);
        item.setNetSalary(net);
        item.setWorkingDays(26);
        item.setPresentDays(26);
        item.setStatus("PAID");
        item.setPayslipNumber("PAY-" + year + String.format("%02d", month) + "-" + teacher.getId().toString().substring(0, 6).toUpperCase());
        payrollItemRepository.save(item);
    }
}
