package com.school.erp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.school.erp.fees.PaymentGatewayService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SchoolErpIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID CLASS_G10_ID = UUID.fromString("70000000-0000-0000-0000-000000000010");
    private static final UUID SUBJECT_MATH_ID = UUID.fromString("72000000-0000-0000-0000-000000000002");

    private String loginAndGetAccessToken(String login, String password) throws Exception {
        String body = objectMapper.writeValueAsString(new LoginPayload(login, password));
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    @Test
    void publicCmsAndAdmissionWorkflowSucceedsEndToEnd() throws Exception {
        mockMvc.perform(get("/api/v1/public/cms/bundle"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.school.name").value("Aurelia International Academy"))
                .andExpect(jsonPath("$.data.sections", hasSize(greaterThanOrEqualTo(3))));

        String appPayload = """
                {
                  "studentFirstName": "Riya",
                  "studentLastName": "Kapoor",
                  "dateOfBirth": "2014-08-20",
                  "gender": "FEMALE",
                  "applyingClassId": "70000000-0000-0000-0000-000000000010",
                  "applyingClassName": "Grade 10",
                  "guardianName": "Sanjay Kapoor",
                  "guardianRelation": "FATHER",
                  "guardianEmail": "sanjay.kapoor@example.com",
                  "guardianPhone": "+91-9876543210",
                  "address": "42 Residency Road"
                }
                """;
        MvcResult appRes = mockMvc.perform(post("/api/v1/public/admissions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(appPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.applicationNumber").isNotEmpty())
                .andReturn();

        JsonNode appJson = objectMapper.readTree(appRes.getResponse().getContentAsString()).path("data");
        String appId = appJson.path("id").asText();
        String appNo = appJson.path("applicationNumber").asText();

        mockMvc.perform(get("/api/v1/public/admissions/track")
                        .param("applicationNumber", appNo)
                        .param("phone", "+91-9876543210"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"));

        String adminToken = loginAndGetAccessToken("superadmin", "Admin@1234");
        String reviewBody = """
                {
                  "status": "APPROVED",
                  "documentsVerified": true,
                  "reviewRemarks": "Verified and approved",
                  "targetClassId": "70000000-0000-0000-0000-000000000010"
                }
                """;
        mockMvc.perform(patch("/api/v1/admissions/applications/" + appId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.admittedStudentId").isNotEmpty());
    }

    @Test
    void roleRestrictionsAndRecordLevelAuthorizationEnforced() throws Exception {
        String parentToken = loginAndGetAccessToken("parent1", "Parent@1234");
        String studentToken = loginAndGetAccessToken("student1", "Student@1234");

        // Parent cannot access admin user list or create exam
        mockMvc.perform(get("/api/v1/users").header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isForbidden());

        // Student cannot create examination
        String examPayload = """
                {"name":"Unauthorized Exam","examType":"TERM","startDate":"2026-10-01","endDate":"2026-10-10"}
                """;
        mockMvc.perform(post("/api/v1/examinations")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(examPayload))
                .andExpect(status().isForbidden());

        // Parent can access their own linked child
        mockMvc.perform(get("/api/v1/students/my").header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].admissionNumber").value("AIA-2026-001"));
    }

    @Test
    void attendanceExamFinanceAndCertificateWorkflowsWork() throws Exception {
        String teacherToken = loginAndGetAccessToken("teacher1", "Teacher@1234");
        String principalToken = loginAndGetAccessToken("principal", "Principal@1234");
        String accountantToken = loginAndGetAccessToken("accountant", "Accountant@1234");
        String parentToken = loginAndGetAccessToken("parent1", "Parent@1234");

        // Fetch linked student ID via parent token
        MvcResult kidsRes = mockMvc.perform(get("/api/v1/students/my")
                        .header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andReturn();
        String studentId = objectMapper.readTree(kidsRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asText();

        // Teacher marks attendance for assigned class G10
        String attBody = String.format("""
                {
                  "classId": "%s",
                  "date": "%s",
                  "source": "MANUAL",
                  "records": [{"studentId": "%s", "status": "PRESENT", "remarks": "On time"}]
                }
                """, CLASS_G10_ID, LocalDate.now(), studentId);
        mockMvc.perform(post("/api/v1/attendance/students/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(attBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].status").value("PRESENT"));

        // Principal creates exam, teacher enters marks, principal publishes, parent reads report card
        String examBody = """
                {"name":"Term 1 Assessment","examType":"TERM","startDate":"2026-09-10","endDate":"2026-09-20"}
                """;
        MvcResult examRes = mockMvc.perform(post("/api/v1/examinations")
                        .header("Authorization", "Bearer " + principalToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(examBody))
                .andExpect(status().isOk())
                .andReturn();
        String examId = objectMapper.readTree(examRes.getResponse().getContentAsString()).path("data").path("id").asText();

        String marksBody = String.format("""
                [{"studentId":"%s","subjectId":"%s","theoryMarks":82,"practicalMarks":10,"internalMarks":5,"maxMarks":100,"absent":false,"verified":true}]
                """, studentId, SUBJECT_MATH_ID);
        mockMvc.perform(post("/api/v1/examinations/" + examId + "/marks")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(marksBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].grade").value("A1"));

        mockMvc.perform(patch("/api/v1/examinations/" + examId + "/publish").param("published", "true")
                        .header("Authorization", "Bearer " + principalToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/results/report-card")
                        .param("examinationId", examId)
                        .param("studentId", studentId)
                        .header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallGrade").value("A1"));

        // Accountant creates invoice, records offline payment, downloads PDF receipt
        String invoiceBody = String.format("""
                {
                  "studentId": "%s",
                  "billingPeriod": "Q2 2026",
                  "dueDate": "2026-10-15",
                  "items": [{"description": "Tuition Fee", "amount": 12000}]
                }
                """, studentId);
        MvcResult invRes = mockMvc.perform(post("/api/v1/fees/invoices")
                        .header("Authorization", "Bearer " + accountantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invoiceBody))
                .andExpect(status().isOk())
                .andReturn();
        String invoiceId = objectMapper.readTree(invRes.getResponse().getContentAsString())
                .path("data").path("invoice").path("id").asText();

        String payBody = String.format("""
                {"invoiceId": "%s", "amount": 12000, "paymentMethod": "UPI", "transactionReference": "UTR-9988"}
                """, invoiceId);
        MvcResult payRes = mockMvc.perform(post("/api/v1/payments/offline")
                        .header("Authorization", "Bearer " + accountantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SUCCESS"))
                .andReturn();
        String paymentId = objectMapper.readTree(payRes.getResponse().getContentAsString()).path("data").path("id").asText();

        mockMvc.perform(get("/api/v1/payments/" + paymentId + "/receipt")
                        .header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // Webhook signature verification test
        String webhookPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_1\",\"order_id\":\"order_1\"}}}}";
        mockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", "bad-signature")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookPayload))
                .andExpect(status().isUnauthorized());

        String validSig = PaymentGatewayService.hmacSha256Hex(webhookPayload, "unit_webhook_secret_456");
        mockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", validSig)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookPayload))
                .andExpect(status().isOk());

        // Principal issues Bonafide certificate & public verifies code
        String certBody = String.format("""
                {"studentId": "%s", "certificateType": "BONAFIDE", "purpose": "Passport"}
                """, studentId);
        MvcResult certRes = mockMvc.perform(post("/api/v1/certificates")
                        .header("Authorization", "Bearer " + principalToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(certBody))
                .andExpect(status().isOk())
                .andReturn();
        String verifyCode = objectMapper.readTree(certRes.getResponse().getContentAsString())
                .path("data").path("verificationCode").asText();

        mockMvc.perform(get("/api/v1/certificates/verify/" + verifyCode))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true));
    }

    @Test
    void feeDueDateAndHolidayAutomaticallySendPersonalParentMobileMessages() throws Exception {
        String accountantToken = loginAndGetAccessToken("accountant", "Accountant@1234");
        String principalToken = loginAndGetAccessToken("principal", "Principal@1234");
        String parentToken = loginAndGetAccessToken("parent1", "Parent@1234");

        MvcResult kidsRes = mockMvc.perform(get("/api/v1/students/my")
                        .header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andReturn();
        String studentId = objectMapper.readTree(kidsRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asText();

        // 1. Invoice with dueDate == today triggers automatic parent mobile fee-due alert
        String dueInvoiceBody = String.format("""
                {
                  "studentId": "%s",
                  "billingPeriod": "Q3 Due Today",
                  "dueDate": "%s",
                  "items": [{"description": "Tuition Fee", "amount": 9500}]
                }
                """, studentId, LocalDate.now());
        mockMvc.perform(post("/api/v1/fees/invoices")
                        .header("Authorization", "Bearer " + accountantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(dueInvoiceBody))
                .andExpect(status().isOk());

        // Re-running fee due check should not duplicate already-sent reminder
        mockMvc.perform(post("/api/v1/communications/alerts/run-fee-due")
                        .header("Authorization", "Bearer " + accountantToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        // 2. Declaring a holiday automatically sends a personal message to every parent's mobile number
        String holidayBody = String.format("""
                {
                  "title": "Founder's Day Holiday",
                  "holidayDate": "%s",
                  "description": "School remains closed for Founder's Day."
                }
                """, LocalDate.now());
        mockMvc.perform(post("/api/v1/communications/alerts/send-holiday")
                        .header("Authorization", "Bearer " + principalToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(holidayBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dispatchedMessages", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.dispatchedMessages[0].mobileNumber").value("+91-9000000010"))
                .andExpect(jsonPath("$.data.dispatchedMessages[0].messageType").value("HOLIDAY_NOTICE"));

        // 3. Parent can see both personal mobile alerts in their log
        mockMvc.perform(get("/api/v1/communications/parent-mobile-messages")
                        .header("Authorization", "Bearer " + parentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].messageType", hasItems("FEE_DUE_REMINDER", "HOLIDAY_NOTICE")))
                .andExpect(jsonPath("$.data[*].mobileNumber", hasItem("+91-9000000010")));
    }

    @Test
    void studentPortalWorkflowsAndSecurityBoundariesWorkEndToEnd() throws Exception {
        String studentToken = loginAndGetAccessToken("student1", "Student@1234");
        String adminToken = loginAndGetAccessToken("superadmin", "Admin@1234");

        // Dashboard, Academics, Homework, Transport, Preferences
        MvcResult dashRes = mockMvc.perform(get("/api/v1/student-portal/dashboard")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.student.admissionNumber").value("AIA-2026-001"))
                .andExpect(jsonPath("$.data.className").value("Grade 10"))
                .andExpect(jsonPath("$.data.latestResult.subjects", hasSize(5)))
                .andReturn();
        String studentId = objectMapper.readTree(dashRes.getResponse().getContentAsString())
                .path("data").path("student").path("id").asText();

        // Student cannot access another class's timetable or study materials
        mockMvc.perform(get("/api/v1/timetable")
                        .param("classId", "70000000-0000-0000-0000-000000000001")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        // Student updates permitted contact field only
        mockMvc.perform(put("/api/v1/student-portal/profile")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+91-9988776655\",\"city\":\"Bengaluru\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value("+91-9988776655"));

        // Student requests restricted blood group change -> admin approves -> student updated
        MvcResult chRes = mockMvc.perform(post("/api/v1/student-portal/profile/change-requests")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fieldName\":\"BLOOD_GROUP\",\"requestedValue\":\"B+\",\"reason\":\"Updated lab record\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andReturn();
        String chId = objectMapper.readTree(chRes.getResponse().getContentAsString()).path("data").path("id").asText();

        mockMvc.perform(patch("/api/v1/student-portal/admin/profile/change-requests/" + chId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approved\":true,\"remarks\":\"Verified medical slip\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // Downloads: Report Card PDF & Attendance CSV & Seeded Study Material PDF
        mockMvc.perform(get("/api/v1/results/report-card/pdf")
                        .param("examinationId", "94000000-0000-0000-0000-000000000001")
                        .param("studentId", studentId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        mockMvc.perform(get("/api/v1/attendance/student/" + studentId + "/report")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("AIA-2026-001")));

        mockMvc.perform(get("/api/v1/academics/materials/93000000-0000-0000-0000-000000000001/download")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // Help & Support ticket workflow
        mockMvc.perform(post("/api/v1/student-portal/support/tickets")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"TRANSPORT\",\"subject\":\"Morning Pickup Timing\",\"description\":\"Requesting confirmation of 07:20 AM arrival.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.ticketNumber").isNotEmpty());

        // Student cannot reply to or review tickets via admin endpoint
        mockMvc.perform(get("/api/v1/student-portal/admin/support/tickets")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        // Duplicate pending certificate request blocked cleanly (400)
        mockMvc.perform(post("/api/v1/student-portal/certificates/requests")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"certificateType\":\"STUDY\",\"purpose\":\"Scholarship\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/student-portal/certificates/requests")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"certificateType\":\"STUDY\",\"purpose\":\"Duplicate\"}"))
                .andExpect(status().isBadRequest());

        // Empty homework submission rejected cleanly (400)
        MvcResult hwMyRes = mockMvc.perform(get("/api/v1/homework/my")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andReturn();
        String hwId = objectMapper.readTree(hwMyRes.getResponse().getContentAsString()).path("data").get(0).path("id").asText();
        mockMvc.perform(multipart("/api/v1/homework/" + hwId + "/submit")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void teacherPortalEndToEndAndRbacSecurity() throws Exception {
        String teacherToken = loginAndGetAccessToken("teacher1", "Teacher@1234");
        String adminToken = loginAndGetAccessToken("superadmin", "Admin@1234");
        String studentToken = loginAndGetAccessToken("student1", "Student@1234");

        // 1. Dashboard & profile & classes & students
        mockMvc.perform(get("/api/v1/teacher-portal/dashboard")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employeeCode").value("TCH-1001"))
                .andExpect(jsonPath("$.data.assignedClasses", hasItem("Grade 10")));

        mockMvc.perform(put("/api/v1/teacher-portal/profile")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+91-9811223344\",\"bio\":\"Senior Mathematics & Olympiad Mentor\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value("+91-9811223344"));

        MvcResult stuListRes = mockMvc.perform(get("/api/v1/teacher-portal/students")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].admissionNumber").value("AIA-2026-001"))
                .andReturn();
        String studentId = objectMapper.readTree(stuListRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asText();

        mockMvc.perform(get("/api/v1/teacher-portal/students/" + studentId + "/overview")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.admissionNumber").value("AIA-2026-001"));

        // 2. Lesson Plan CRUD
        MvcResult lpRes = mockMvc.perform(post("/api/v1/teacher-portal/lesson-plans")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000010\"," +
                                "\"subjectId\":\"72000000-0000-0000-0000-000000000002\"," +
                                "\"chapterName\":\"Chapter 10: Circles\"," +
                                "\"topic\":\"Tangent Properties\"," +
                                "\"learningObjectives\":\"Prove tangent-radius perpendicularity\"," +
                                "\"plannedDate\":\"2026-12-30\",\"planScope\":\"DAILY\",\"status\":\"PLANNED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.chapterName").value("Chapter 10: Circles"))
                .andReturn();
        String lpId = objectMapper.readTree(lpRes.getResponse().getContentAsString()).path("data").path("id").asText();

        mockMvc.perform(put("/api/v1/teacher-portal/lesson-plans/" + lpId)
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000010\"," +
                                "\"subjectId\":\"72000000-0000-0000-0000-000000000002\"," +
                                "\"chapterName\":\"Chapter 10: Circles\"," +
                                "\"topic\":\"Tangent Properties Updated\"," +
                                "\"learningObjectives\":\"Prove tangent-radius perpendicularity\"," +
                                "\"plannedDate\":\"2026-12-30\",\"planScope\":\"WEEKLY\",\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        mockMvc.perform(delete("/api/v1/teacher-portal/lesson-plans/" + lpId)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk());

        // 3. Analytics & PDF / CSV downloads & Salary Payslip PDF
        mockMvc.perform(get("/api/v1/teacher-portal/analytics")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalStudents").value(greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/v1/teacher-portal/analytics/export.csv")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("AIA-2026-001")));

        mockMvc.perform(get("/api/v1/teacher-portal/analytics/export.pdf")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        MvcResult payRes = mockMvc.perform(get("/api/v1/payroll/my-payslips/summary")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employeeCode").value("TCH-1001"))
                .andExpect(jsonPath("$.data.payslips", hasSize(greaterThanOrEqualTo(2))))
                .andReturn();
        String payslipId = objectMapper.readTree(payRes.getResponse().getContentAsString())
                .path("data").path("payslips").get(0).path("id").asText();

        mockMvc.perform(get("/api/v1/payroll/my-payslips/" + payslipId + "/pdf")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // 4. Security & validation boundaries (must enforce on Java backend)
        mockMvc.perform(get("/api/v1/teacher-portal/dashboard")
                        .header("Authorization", "Bearer invalid.expired.jwt"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/teacher-portal/dashboard")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/payroll/salary-structures")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/payroll/runs")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/reports/executive-summary")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // Unassigned class Grade 1 blocked for teacher1
        mockMvc.perform(get("/api/v1/students")
                        .param("classId", "70000000-0000-0000-0000-000000000001")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/teacher-portal/analytics")
                        .param("classId", "70000000-0000-0000-0000-000000000001")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // Negative or exceeding marks blocked cleanly on unpublished exam (400), and published exam blocked cleanly (403)
        mockMvc.perform(post("/api/v1/examinations/94000000-0000-0000-0000-000000000001/marks")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"studentId\":\"" + studentId + "\"," +
                                "\"subjectId\":\"72000000-0000-0000-0000-000000000002\"," +
                                "\"theoryMarks\":80,\"practicalMarks\":0,\"internalMarks\":15,\"maxMarks\":100,\"absent\":false,\"verified\":true}]"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/examinations/94000000-0000-0000-0000-000000000002/marks")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"studentId\":\"" + studentId + "\"," +
                                "\"subjectId\":\"72000000-0000-0000-0000-000000000002\"," +
                                "\"theoryMarks\":-5,\"practicalMarks\":0,\"internalMarks\":0,\"maxMarks\":100,\"absent\":false,\"verified\":false}]"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/examinations/94000000-0000-0000-0000-000000000002/marks")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"studentId\":\"" + studentId + "\"," +
                                "\"subjectId\":\"72000000-0000-0000-0000-000000000002\"," +
                                "\"theoryMarks\":95,\"practicalMarks\":20,\"internalMarks\":0,\"maxMarks\":100,\"absent\":false,\"verified\":false}]"))
                .andExpect(status().isBadRequest());

        // Phase 4 Attendance QA: Monthly report CSV + future/empty/duplicate/unauthorized attendance blocks
        LocalDate attDate = LocalDate.now().minusDays(2);
        mockMvc.perform(post("/api/v1/attendance/students/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000010\"," +
                                "\"date\":\"" + attDate + "\",\"preventDuplicate\":true," +
                                "\"records\":[{\"studentId\":\"" + studentId + "\",\"status\":\"PRESENT\",\"remarks\":\"QA\"}]}"))
                .andExpect(status().isOk());

        // Duplicate blocked cleanly (400)
        mockMvc.perform(post("/api/v1/attendance/students/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000010\"," +
                                "\"date\":\"" + attDate + "\",\"preventDuplicate\":true," +
                                "\"records\":[{\"studentId\":\"" + studentId + "\",\"status\":\"ABSENT\",\"remarks\":\"Dup\"}]}"))
                .andExpect(status().isBadRequest());

        // Future date blocked cleanly (400) & unassigned class blocked (403)
        mockMvc.perform(post("/api/v1/attendance/students/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000010\"," +
                                "\"date\":\"" + LocalDate.now().plusDays(2) + "\",\"preventDuplicate\":true," +
                                "\"records\":[{\"studentId\":\"" + studentId + "\",\"status\":\"PRESENT\"}]}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/attendance/students/bulk")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classId\":\"70000000-0000-0000-0000-000000000001\"," +
                                "\"date\":\"" + LocalDate.now() + "\",\"preventDuplicate\":true," +
                                "\"records\":[{\"studentId\":\"" + studentId + "\",\"status\":\"PRESENT\"}]}"))
                .andExpect(status().isForbidden());

        // Monthly summary & CSV export
        mockMvc.perform(get("/api/v1/attendance/class/70000000-0000-0000-0000-000000000010/monthly")
                        .param("month", String.valueOf(attDate.getMonthValue()))
                        .param("year", String.valueOf(attDate.getYear()))
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.rows", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(get("/api/v1/attendance/class/70000000-0000-0000-0000-000000000010/monthly/report")
                        .param("month", String.valueOf(attDate.getMonthValue()))
                        .param("year", String.valueOf(attDate.getYear()))
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("AIA-2026-001")));

        // Phase 5 Homework invalid file extension & deadline before issue date rejected (400)
        org.springframework.mock.web.MockMultipartFile badFile = new org.springframework.mock.web.MockMultipartFile(
                "file", "malware.exe", "application/octet-stream", "MZ".getBytes());
        mockMvc.perform(multipart("/api/v1/homework/with-attachment")
                        .file(badFile)
                        .param("classId", "70000000-0000-0000-0000-000000000010")
                        .param("subjectId", "72000000-0000-0000-0000-000000000002")
                        .param("title", "Bad Ext Test")
                        .param("description", "Desc")
                        .param("assignedDate", LocalDate.now().toString())
                        .param("dueDate", LocalDate.now().plusDays(2).toString())
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/homework/with-attachment")
                        .param("classId", "70000000-0000-0000-0000-000000000010")
                        .param("subjectId", "72000000-0000-0000-0000-000000000002")
                        .param("title", "Invalid Date Homework")
                        .param("description", "Desc")
                        .param("assignedDate", LocalDate.now().toString())
                        .param("dueDate", LocalDate.now().minusDays(2).toString())
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isBadRequest());

        // Confirm admin still works cleanly
        mockMvc.perform(get("/api/v1/reports/executive-summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    private record LoginPayload(String login, String password) {}
}
