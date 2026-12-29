package com.school.erp.config;

import com.school.erp.academic.ClassSubject;
import com.school.erp.academic.ClassSubjectRepository;
import com.school.erp.common.AppConstants;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Guardian;
import com.school.erp.student.GuardianRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentGuardian;
import com.school.erp.student.StudentGuardianRepository;
import com.school.erp.student.StudentRepository;
import com.school.erp.user.Role;
import com.school.erp.user.RoleRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;

@Component
@Order(1)
public class BootstrapDataRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapDataRunner.class);

    private static final UUID CLASS_G10_ID = UUID.fromString("70000000-0000-0000-0000-000000000010");
    private static final UUID SECTION_G10A_ID = UUID.fromString("71000000-0000-0000-0000-000000000010");
    private static final UUID SUBJECT_MATH_ID = UUID.fromString("72000000-0000-0000-0000-000000000002");
    private static final UUID DEPT_MATH_ID = UUID.fromString("60000000-0000-0000-0000-000000000002");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StaffRepository staffRepository;
    private final StudentRepository studentRepository;
    private final GuardianRepository guardianRepository;
    private final StudentGuardianRepository studentGuardianRepository;
    private final ClassSubjectRepository classSubjectRepository;
    private final PasswordEncoder passwordEncoder;

    public BootstrapDataRunner(UserRepository userRepository,
                               RoleRepository roleRepository,
                               StaffRepository staffRepository,
                               StudentRepository studentRepository,
                               GuardianRepository guardianRepository,
                               StudentGuardianRepository studentGuardianRepository,
                               ClassSubjectRepository classSubjectRepository,
                               PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.staffRepository = staffRepository;
        this.studentRepository = studentRepository;
        this.guardianRepository = guardianRepository;
        this.studentGuardianRepository = studentGuardianRepository;
        this.classSubjectRepository = classSubjectRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        if (roleRepository.findBySchoolIdAndCode(schoolId, "SUPER_ADMIN").isEmpty()) {
            return;
        }

        createUser(schoolId, "superadmin", "admin@aurelia.example.edu", "Platform", "Administrator", "Admin@1234", "SUPER_ADMIN");
        createUser(schoolId, "principal", "principal@aurelia.example.edu", "Dr. Kavita", "Menon", "Principal@1234", "PRINCIPAL");
        createUser(schoolId, "accountant", "accounts@aurelia.example.edu", "Rohan", "Desai", "Accountant@1234", "ACCOUNTANT");
        createUser(schoolId, "librarian", "library@aurelia.example.edu", "Meera", "Nair", "Librarian@1234", "LIBRARIAN");
        createUser(schoolId, "transport", "transport@aurelia.example.edu", "Suresh", "Kulkarni", "Transport@1234", "TRANSPORT_MANAGER");
        createUser(schoolId, "hr", "hr@aurelia.example.edu", "Ananya", "Sharma", "Hr@123456", "HR_MANAGER");
        createUser(schoolId, "reception", "frontdesk@aurelia.example.edu", "Priya", "Verma", "Reception@1234", "RECEPTIONIST");

        User teacherUser = createUser(schoolId, "teacher1", "teacher@aurelia.example.edu", "Arjun", "Patel", "Teacher@1234", "TEACHER");
        Staff teacher = new Staff();
        teacher.setSchoolId(schoolId);
        teacher.setBranchId(AppConstants.DEFAULT_BRANCH_ID);
        teacher.setUserId(teacherUser.getId());
        teacher.setDepartmentId(DEPT_MATH_ID);
        teacher.setEmployeeCode("TCH-1001");
        teacher.setDesignation("Senior Mathematics Educator");
        teacher.setJoiningDate(LocalDate.of(2022, 6, 1));
        teacher.setQualification("M.Sc. Mathematics, B.Ed.");
        teacher.setExperienceYears(BigDecimal.valueOf(8.0));
        teacher.setTeacher(true);
        teacher.setSubjectsSummary("Mathematics, Applied Calculus");
        teacher.setShowOnWebsite(true);
        teacher.setBio("Lead faculty for Grade 10 & Grade 12 Mathematics with focus on conceptual problem solving.");
        Staff savedTeacher = staffRepository.save(teacher);

        ClassSubject cs = new ClassSubject();
        cs.setSchoolId(schoolId);
        cs.setSessionId(AppConstants.DEFAULT_SESSION_ID);
        cs.setClassId(CLASS_G10_ID);
        cs.setSectionId(SECTION_G10A_ID);
        cs.setSubjectId(SUBJECT_MATH_ID);
        cs.setTeacherId(savedTeacher.getId());
        cs.setPeriodsPerWeek(6);
        classSubjectRepository.save(cs);

        User studentUser = createUser(schoolId, "student1", "student@aurelia.example.edu", "Aarav", "Rao", "Student@1234", "STUDENT");
        Student student = new Student();
        student.setSchoolId(schoolId);
        student.setBranchId(AppConstants.DEFAULT_BRANCH_ID);
        student.setUserId(studentUser.getId());
        student.setAdmissionNumber("AIA-2026-001");
        student.setRollNumber("10A-01");
        student.setFirstName("Aarav");
        student.setLastName("Rao");
        student.setDateOfBirth(LocalDate.of(2011, 5, 14));
        student.setGender("MALE");
        student.setEmail("student@aurelia.example.edu");
        student.setPhone("+91-9000000011");
        student.setCurrentClassId(CLASS_G10_ID);
        student.setCurrentSectionId(SECTION_G10A_ID);
        student.setCurrentSessionId(AppConstants.DEFAULT_SESSION_ID);
        student.setAdmissionDate(LocalDate.of(2024, 4, 1));
        student.setStatus("ACTIVE");
        Student savedStudent = studentRepository.save(student);

        User parentUser = createUser(schoolId, "parent1", "parent@aurelia.example.edu", "Vikram", "Rao", "Parent@1234", "PARENT");
        Guardian guardian = new Guardian();
        guardian.setSchoolId(schoolId);
        guardian.setUserId(parentUser.getId());
        guardian.setFullName("Vikram Rao");
        guardian.setRelationType("FATHER");
        guardian.setEmail("parent@aurelia.example.edu");
        guardian.setPhone("+91-9000000010");
        guardian.setOccupation("Engineering Manager");
        Guardian savedGuardian = guardianRepository.save(guardian);

        StudentGuardian link = new StudentGuardian();
        link.setStudentId(savedStudent.getId());
        link.setGuardianId(savedGuardian.getId());
        link.setRelationship("FATHER");
        link.setPrimaryGuardian(true);
        link.setCanPickup(true);
        studentGuardianRepository.save(link);

        log.info("Bootstrapped initial ERP role accounts and reference links.");
    }

    private User createUser(UUID schoolId, String username, String email, String firstName, String lastName,
                            String rawPassword, String roleCode) {
        Role role = roleRepository.findBySchoolIdAndCode(schoolId, roleCode).orElseThrow();
        User u = new User();
        u.setSchoolId(schoolId);
        u.setBranchId(AppConstants.DEFAULT_BRANCH_ID);
        u.setUsername(username);
        u.setEmail(email);
        u.setFirstName(firstName);
        u.setLastName(lastName);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setActive(true);
        u.setRoles(Set.of(role));
        return userRepository.save(u);
    }
}
