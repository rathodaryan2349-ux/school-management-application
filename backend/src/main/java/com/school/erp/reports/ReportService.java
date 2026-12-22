package com.school.erp.reports;

import com.school.erp.admission.AdmissionApplicationRepository;
import com.school.erp.admission.AdmissionEnquiryRepository;
import com.school.erp.attendance.AttendanceRecordRepository;
import com.school.erp.fees.Expense;
import com.school.erp.fees.ExpenseRepository;
import com.school.erp.fees.FeeInvoice;
import com.school.erp.fees.FeeInvoiceRepository;
import com.school.erp.fees.Payment;
import com.school.erp.fees.PaymentRepository;
import com.school.erp.library.BookIssueRepository;
import com.school.erp.library.BookRepository;
import com.school.erp.staff.LeaveRequestRepository;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import com.school.erp.transport.VehicleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class ReportService {

    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final AdmissionApplicationRepository applicationRepository;
    private final AdmissionEnquiryRepository enquiryRepository;
    private final FeeInvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final ExpenseRepository expenseRepository;
    private final LeaveRequestRepository leaveRepository;
    private final BookRepository bookRepository;
    private final BookIssueRepository bookIssueRepository;
    private final VehicleRepository vehicleRepository;

    public ReportService(StudentRepository studentRepository,
                         StaffRepository staffRepository,
                         AttendanceRecordRepository attendanceRepository,
                         AdmissionApplicationRepository applicationRepository,
                         AdmissionEnquiryRepository enquiryRepository,
                         FeeInvoiceRepository invoiceRepository,
                         PaymentRepository paymentRepository,
                         ExpenseRepository expenseRepository,
                         LeaveRequestRepository leaveRepository,
                         BookRepository bookRepository,
                         BookIssueRepository bookIssueRepository,
                         VehicleRepository vehicleRepository) {
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.attendanceRepository = attendanceRepository;
        this.applicationRepository = applicationRepository;
        this.enquiryRepository = enquiryRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.expenseRepository = expenseRepository;
        this.leaveRepository = leaveRepository;
        this.bookRepository = bookRepository;
        this.bookIssueRepository = bookIssueRepository;
        this.vehicleRepository = vehicleRepository;
    }

    @Transactional(readOnly = true)
    public ExecutiveSummaryDto getExecutiveSummary(UUID schoolId) {
        LocalDate today = LocalDate.now();
        long totalStudents = studentRepository.countBySchoolIdAndDeletedAtIsNull(schoolId);
        long totalStaff = staffRepository.countBySchoolIdAndDeletedAtIsNull(schoolId);
        long totalTeachers = staffRepository.countBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId);
        long todayMarked = attendanceRepository.countBySchoolIdAndAttendanceDate(schoolId, today);
        long todayPresent = attendanceRepository.countBySchoolIdAndAttendanceDateAndStatus(schoolId, today, "PRESENT");
        long pendingApplications = applicationRepository.countBySchoolIdAndStatus(schoolId, "SUBMITTED");
        long openEnquiries = enquiryRepository.countBySchoolIdAndStatus(schoolId, "NEW");
        long pendingLeaves = leaveRepository.countBySchoolIdAndStatus(schoolId, "PENDING");

        List<FeeInvoice> invoices = invoiceRepository.findBySchoolIdOrderByIssueDateDesc(schoolId);
        BigDecimal totalBilled = invoices.stream().map(FeeInvoice::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCollected = paymentRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId).stream()
                .filter(p -> "SUCCESS".equals(p.getStatus()))
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalOutstanding = invoices.stream()
                .map(i -> i.getTotalAmount().subtract(i.getPaidAmount()).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalExpenses = expenseRepository.findBySchoolIdOrderByExpenseDateDesc(schoolId).stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalBooks = bookRepository.findBySchoolIdOrderByTitleAsc(schoolId).size();
        long activeIssues = bookIssueRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId).stream()
                .filter(i -> "ISSUED".equals(i.getStatus())).count();
        long fleetCount = vehicleRepository.findBySchoolIdOrderByRegistrationNumberAsc(schoolId).size();

        return new ExecutiveSummaryDto(
                totalStudents, totalTeachers, totalStaff,
                todayMarked, todayPresent,
                pendingApplications, openEnquiries, pendingLeaves,
                totalBilled, totalCollected, totalOutstanding, totalExpenses,
                totalBooks, activeIssues, fleetCount
        );
    }

    @Transactional(readOnly = true)
    public String exportStudentsCsv(UUID schoolId) {
        StringBuilder sb = new StringBuilder("AdmissionNumber,FullName,Gender,DateOfBirth,Email,Phone,Status\n");
        List<Student> students = studentRepository.findAll().stream()
                .filter(s -> s.getSchoolId().equals(schoolId) && s.getDeletedAt() == null)
                .toList();
        for (Student s : students) {
            sb.append(csv(s.getAdmissionNumber())).append(',')
              .append(csv(s.getFullName())).append(',')
              .append(csv(s.getGender())).append(',')
              .append(s.getDateOfBirth()).append(',')
              .append(csv(s.getEmail())).append(',')
              .append(csv(s.getPhone())).append(',')
              .append(csv(s.getStatus())).append('\n');
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public String exportFeesCsv(UUID schoolId) {
        StringBuilder sb = new StringBuilder("InvoiceNumber,BillingPeriod,IssueDate,DueDate,TotalAmount,PaidAmount,Status\n");
        for (FeeInvoice inv : invoiceRepository.findBySchoolIdOrderByIssueDateDesc(schoolId)) {
            sb.append(csv(inv.getInvoiceNumber())).append(',')
              .append(csv(inv.getBillingPeriod())).append(',')
              .append(inv.getIssueDate()).append(',')
              .append(inv.getDueDate()).append(',')
              .append(inv.getTotalAmount()).append(',')
              .append(inv.getPaidAmount()).append(',')
              .append(csv(inv.getStatus())).append('\n');
        }
        return sb.toString();
    }

    private String csv(String v) {
        if (v == null) return "";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }

    public record ExecutiveSummaryDto(
            long totalStudents, long totalTeachers, long totalStaff,
            long todayAttendanceMarked, long todayAttendancePresent,
            long pendingApplications, long openEnquiries, long pendingLeaves,
            BigDecimal totalBilledFees, BigDecimal totalCollectedFees,
            BigDecimal totalOutstandingFees, BigDecimal totalExpenses,
            long totalBookTitles, long activeBookIssues, long totalVehicles
    ) {}
}
