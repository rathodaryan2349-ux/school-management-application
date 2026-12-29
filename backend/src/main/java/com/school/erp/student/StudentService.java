package com.school.erp.student;

import com.school.erp.common.FileStorageService;
import com.school.erp.common.PagedResponse;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.user.Role;
import com.school.erp.user.RoleRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final GuardianRepository guardianRepository;
    private final StudentGuardianRepository studentGuardianRepository;
    private final StudentDocumentRepository documentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final SchoolService schoolService;
    private final FileStorageService fileStorageService;
    private final SecurityGuard securityGuard;

    public StudentService(StudentRepository studentRepository,
                          GuardianRepository guardianRepository,
                          StudentGuardianRepository studentGuardianRepository,
                          StudentDocumentRepository documentRepository,
                          EnrollmentRepository enrollmentRepository,
                          UserRepository userRepository,
                          RoleRepository roleRepository,
                          PasswordEncoder passwordEncoder,
                          SchoolService schoolService,
                          FileStorageService fileStorageService,
                          SecurityGuard securityGuard) {
        this.studentRepository = studentRepository;
        this.guardianRepository = guardianRepository;
        this.studentGuardianRepository = studentGuardianRepository;
        this.documentRepository = documentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.schoolService = schoolService;
        this.fileStorageService = fileStorageService;
        this.securityGuard = securityGuard;
    }

    @Transactional(readOnly = true)
    public PagedResponse<Student> listStudents(UUID schoolId, UUID classId, String status, String search, int page, int size) {
        return PagedResponse.from(studentRepository.searchStudents(
                schoolId, classId, status, search, PageRequest.of(page, Math.min(size, 100))));
    }

    @Transactional(readOnly = true)
    public PagedResponse<Student> listStudentsForPrincipal(UserPrincipal principal, UUID classId, String status, String search, int page, int size) {
        if (securityGuard.isTeacherOnly(principal)) {
            List<UUID> assignedClasses = securityGuard.getTeacherAssignedClassIds(principal);
            if (assignedClasses.isEmpty()) {
                return new PagedResponse<>(List.of(), page, size, 0, 0, true);
            }
            if (classId != null) {
                if (!assignedClasses.contains(classId)) {
                    throw new UnauthorizedAccessException("Teachers may only access students from assigned classes");
                }
                return listStudents(principal.getSchoolId(), classId, status, search, page, size);
            }
            List<Student> filtered = assignedClasses.stream()
                    .flatMap(cid -> studentRepository.findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(principal.getSchoolId(), cid).stream())
                    .filter(s -> status == null || status.isBlank() || status.equalsIgnoreCase(s.getStatus()))
                    .filter(s -> search == null || search.isBlank()
                            || s.getFullName().toLowerCase().contains(search.trim().toLowerCase())
                            || s.getAdmissionNumber().toLowerCase().contains(search.trim().toLowerCase()))
                    .toList();
            int safeSize = Math.max(1, Math.min(size, 100));
            int from = Math.min(page * safeSize, filtered.size());
            int to = Math.min(from + safeSize, filtered.size());
            int totalPages = (int) Math.ceil((double) filtered.size() / safeSize);
            boolean isLast = totalPages == 0 || page + 1 >= totalPages;
            return new PagedResponse<>(filtered.subList(from, to), page, safeSize, filtered.size(), totalPages, isLast);
        }
        return listStudents(principal.getSchoolId(), classId, status, search, page, size);
    }

    @Transactional(readOnly = true)
    public List<Student> myChildrenOrSelf(UserPrincipal principal) {
        List<UUID> ids = securityGuard.getLinkedStudentIds(principal);
        if (ids.isEmpty()) {
            return List.of();
        }
        return studentRepository.findAllById(ids).stream()
                .filter(s -> s.getDeletedAt() == null)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentDetailDto getStudentDetail(UserPrincipal principal, UUID studentId) {
        if (!securityGuard.canAccessStudent(principal, studentId)) {
            throw new UnauthorizedAccessException("Not authorized to view this student record");
        }
        Student student = findStudent(principal.getSchoolId(), studentId);
        List<GuardianLinkDto> guardians = studentGuardianRepository.findByStudentId(studentId).stream()
                .map(link -> {
                    Guardian g = guardianRepository.findById(link.getGuardianId()).orElse(null);
                    return g == null ? null : new GuardianLinkDto(g, link.getRelationship(), link.isPrimaryGuardian(), link.isCanPickup());
                })
                .filter(x -> x != null)
                .toList();
        List<StudentDocument> docs = documentRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        List<Enrollment> enrollments = enrollmentRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        return new StudentDetailDto(student, guardians, docs, enrollments);
    }

    @Transactional
    public Student registerStudent(UUID schoolId, UUID branchId, RegisterStudentDto dto) {
        String admNo = dto.admissionNumber() != null && !dto.admissionNumber().isBlank()
                ? dto.admissionNumber().trim().toUpperCase()
                : "ADM-" + System.currentTimeMillis();

        studentRepository.findBySchoolIdAndAdmissionNumberAndDeletedAtIsNull(schoolId, admNo)
                .ifPresent(s -> { throw new BusinessRuleException("Admission number already exists: " + admNo); });

        UUID sessionId = dto.sessionId() != null
                ? dto.sessionId()
                : schoolService.getCurrentSession(schoolId).getId();

        Student student = new Student();
        student.setSchoolId(schoolId);
        student.setBranchId(branchId);
        student.setAdmissionNumber(admNo);
        student.setRollNumber(dto.rollNumber());
        student.setFirstName(dto.firstName().trim());
        student.setLastName(dto.lastName() == null ? null : dto.lastName().trim());
        student.setDateOfBirth(dto.dateOfBirth());
        student.setGender(dto.gender().trim().toUpperCase());
        student.setBloodGroup(dto.bloodGroup());
        student.setEmail(dto.email());
        student.setPhone(dto.phone());
        student.setAddress(dto.address());
        student.setCity(dto.city());
        student.setState(dto.state());
        student.setPostalCode(dto.postalCode());
        student.setCurrentClassId(dto.classId());
        student.setCurrentSectionId(dto.sectionId());
        student.setCurrentSessionId(sessionId);
        student.setAdmissionDate(dto.admissionDate() != null ? dto.admissionDate() : LocalDate.now());
        student.setPreviousSchool(dto.previousSchool());
        student.setMedicalNotes(dto.medicalNotes());
        student.setStatus("ACTIVE");

        if (dto.createPortalAccount() && dto.email() != null && !dto.email().isBlank()) {
            User user = createPortalUser(schoolId, branchId, admNo.toLowerCase(), dto.email(),
                    dto.firstName(), dto.lastName(), dto.phone(),
                    dto.portalPassword() != null && !dto.portalPassword().isBlank() ? dto.portalPassword() : "Student@123",
                    "STUDENT");
            student.setUserId(user.getId());
        }

        Student saved = studentRepository.save(student);

        if (dto.classId() != null) {
            Enrollment enrollment = new Enrollment();
            enrollment.setSchoolId(schoolId);
            enrollment.setStudentId(saved.getId());
            enrollment.setSessionId(sessionId);
            enrollment.setClassId(dto.classId());
            enrollment.setSectionId(dto.sectionId());
            enrollment.setRollNumber(dto.rollNumber());
            enrollment.setStatus("ENROLLED");
            enrollmentRepository.save(enrollment);
        }

        if (dto.guardianName() != null && !dto.guardianName().isBlank() && dto.guardianPhone() != null && !dto.guardianPhone().isBlank()) {
            linkGuardian(schoolId, branchId, saved.getId(), new LinkGuardianDto(
                    null, dto.guardianName(), dto.guardianRelation() == null ? "PARENT" : dto.guardianRelation(),
                    dto.guardianEmail(), dto.guardianPhone(), null, true, true,
                    dto.createParentAccount(), dto.parentPassword()));
        }

        return saved;
    }

    @Transactional
    public Student updateStudent(UUID schoolId, UUID studentId, UpdateStudentDto dto) {
        Student student = findStudent(schoolId, studentId);
        if (dto.firstName() != null) student.setFirstName(dto.firstName().trim());
        if (dto.lastName() != null) student.setLastName(dto.lastName().trim());
        if (dto.rollNumber() != null) student.setRollNumber(dto.rollNumber());
        if (dto.phone() != null) student.setPhone(dto.phone());
        if (dto.email() != null) student.setEmail(dto.email());
        if (dto.address() != null) student.setAddress(dto.address());
        if (dto.bloodGroup() != null) student.setBloodGroup(dto.bloodGroup());
        if (dto.medicalNotes() != null) student.setMedicalNotes(dto.medicalNotes());
        if (dto.classId() != null) student.setCurrentClassId(dto.classId());
        if (dto.sectionId() != null) student.setCurrentSectionId(dto.sectionId());
        if (dto.status() != null) student.setStatus(dto.status().trim().toUpperCase());
        return studentRepository.save(student);
    }

    @Transactional
    public Guardian linkGuardian(UUID schoolId, UUID branchId, UUID studentId, LinkGuardianDto dto) {
        Student student = findStudent(schoolId, studentId);
        Guardian guardian;
        if (dto.existingGuardianId() != null) {
            guardian = guardianRepository.findById(dto.existingGuardianId())
                    .filter(g -> g.getSchoolId().equals(schoolId) && g.getDeletedAt() == null)
                    .orElseThrow(() -> new ResourceNotFoundException("Guardian not found"));
        } else {
            guardian = guardianRepository.findBySchoolIdAndPhoneAndDeletedAtIsNull(schoolId, dto.phone().trim())
                    .orElseGet(() -> {
                        Guardian g = new Guardian();
                        g.setSchoolId(schoolId);
                        g.setFullName(dto.fullName().trim());
                        g.setRelationType(dto.relationship() == null ? "PARENT" : dto.relationship().toUpperCase());
                        g.setEmail(dto.email());
                        g.setPhone(dto.phone().trim());
                        g.setOccupation(dto.occupation());
                        g.setAddress(student.getAddress());
                        if (dto.createPortalAccount() && dto.email() != null && !dto.email().isBlank()) {
                            String[] parts = dto.fullName().trim().split("\\s+", 2);
                            String username = "parent_" + dto.phone().replaceAll("[^0-9]", "");
                            User u = createPortalUser(schoolId, branchId, username, dto.email(),
                                    parts[0], parts.length > 1 ? parts[1] : "", dto.phone(),
                                    dto.portalPassword() != null && !dto.portalPassword().isBlank() ? dto.portalPassword() : "Parent@123",
                                    "PARENT");
                            g.setUserId(u.getId());
                        }
                        return guardianRepository.save(g);
                    });
        }

        if (!studentGuardianRepository.existsByStudentIdAndGuardianId(studentId, guardian.getId())) {
            StudentGuardian sg = new StudentGuardian();
            sg.setStudentId(studentId);
            sg.setGuardianId(guardian.getId());
            sg.setRelationship(dto.relationship() == null ? "PARENT" : dto.relationship().toUpperCase());
            sg.setPrimaryGuardian(dto.primaryGuardian());
            sg.setCanPickup(dto.canPickup());
            studentGuardianRepository.save(sg);
        }
        return guardian;
    }

    @Transactional
    public Student promoteStudent(UUID schoolId, UUID studentId, PromoteStudentDto dto) {
        Student student = findStudent(schoolId, studentId);
        UUID prevEnrollmentId = student.getCurrentSessionId() == null ? null :
                enrollmentRepository.findByStudentIdAndSessionId(studentId, student.getCurrentSessionId())
                        .map(e -> {
                            e.setStatus("PROMOTED");
                            enrollmentRepository.save(e);
                            return e.getId();
                        })
                        .orElse(null);

        student.setCurrentSessionId(dto.targetSessionId());
        student.setCurrentClassId(dto.targetClassId());
        student.setCurrentSectionId(dto.targetSectionId());
        student.setRollNumber(dto.newRollNumber());
        if ("ALUMNI".equalsIgnoreCase(dto.status())) {
            student.setStatus("ALUMNI");
        }
        Student updated = studentRepository.save(student);

        Enrollment next = new Enrollment();
        next.setSchoolId(schoolId);
        next.setStudentId(studentId);
        next.setSessionId(dto.targetSessionId());
        next.setClassId(dto.targetClassId());
        next.setSectionId(dto.targetSectionId());
        next.setRollNumber(dto.newRollNumber());
        next.setStatus("ENROLLED");
        next.setPromotedFromId(prevEnrollmentId);
        enrollmentRepository.save(next);
        return updated;
    }

    @Transactional
    public StudentDocument uploadDocument(UUID schoolId, UUID studentId, UUID uploadedBy,
                                          String documentType, String title, MultipartFile file) {
        findStudent(schoolId, studentId);
        var stored = fileStorageService.store(file, "students/" + studentId);
        StudentDocument doc = new StudentDocument();
        doc.setSchoolId(schoolId);
        doc.setStudentId(studentId);
        doc.setDocumentType(documentType.trim().toUpperCase());
        doc.setTitle(title.trim());
        doc.setFilePath(stored.relativePath());
        doc.setContentType(stored.contentType());
        doc.setFileSize(stored.size());
        doc.setUploadedBy(uploadedBy);
        return documentRepository.save(doc);
    }

    @Transactional(readOnly = true)
    public List<Guardian> listGuardians(UUID schoolId) {
        return guardianRepository.findBySchoolIdAndDeletedAtIsNullOrderByFullNameAsc(schoolId);
    }

    @Transactional
    public void softDeleteStudent(UUID schoolId, UUID studentId) {
        Student student = findStudent(schoolId, studentId);
        student.setStatus("WITHDRAWN");
        student.setDeletedAt(Instant.now());
        studentRepository.save(student);
    }

    private Student findStudent(UUID schoolId, UUID studentId) {
        return studentRepository.findById(studentId)
                .filter(s -> s.getSchoolId().equals(schoolId) && s.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
    }

    private User createPortalUser(UUID schoolId, UUID branchId, String preferredUsername, String email,
                                  String firstName, String lastName, String phone, String rawPassword, String roleCode) {
        Role role = roleRepository.findBySchoolIdAndCode(schoolId, roleCode)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleCode));
        String cleanEmail = email.trim().toLowerCase();
        return userRepository.findBySchoolIdAndEmailIgnoreCaseAndDeletedAtIsNull(schoolId, cleanEmail)
                .orElseGet(() -> {
                    String uname = preferredUsername;
                    if (userRepository.findBySchoolIdAndUsernameIgnoreCaseAndDeletedAtIsNull(schoolId, uname).isPresent()) {
                        uname = uname + "_" + UUID.randomUUID().toString().substring(0, 4);
                    }
                    User user = new User();
                    user.setSchoolId(schoolId);
                    user.setBranchId(branchId);
                    user.setUsername(uname);
                    user.setEmail(cleanEmail);
                    user.setPhone(phone);
                    user.setFirstName(firstName.trim());
                    user.setLastName(lastName == null ? null : lastName.trim());
                    user.setPasswordHash(passwordEncoder.encode(rawPassword));
                    user.setActive(true);
                    user.setRoles(Set.of(role));
                    return userRepository.save(user);
                });
    }

    public record RegisterStudentDto(
            String admissionNumber,
            String rollNumber,
            @NotBlank String firstName,
            String lastName,
            @NotNull LocalDate dateOfBirth,
            @NotBlank String gender,
            String bloodGroup,
            String email,
            String phone,
            String address,
            String city,
            String state,
            String postalCode,
            UUID classId,
            UUID sectionId,
            UUID sessionId,
            LocalDate admissionDate,
            String previousSchool,
            String medicalNotes,
            boolean createPortalAccount,
            String portalPassword,
            String guardianName,
            String guardianRelation,
            String guardianEmail,
            String guardianPhone,
            boolean createParentAccount,
            String parentPassword
    ) {}

    public record UpdateStudentDto(
            String firstName,
            String lastName,
            String rollNumber,
            String phone,
            String email,
            String address,
            String bloodGroup,
            String medicalNotes,
            UUID classId,
            UUID sectionId,
            String status
    ) {}

    public record LinkGuardianDto(
            UUID existingGuardianId,
            String fullName,
            String relationship,
            String email,
            String phone,
            String occupation,
            boolean primaryGuardian,
            boolean canPickup,
            boolean createPortalAccount,
            String portalPassword
    ) {}

    public record PromoteStudentDto(
            @NotNull UUID targetSessionId,
            @NotNull UUID targetClassId,
            UUID targetSectionId,
            String newRollNumber,
            String status
    ) {}

    public record GuardianLinkDto(Guardian guardian, String relationship, boolean primaryGuardian, boolean canPickup) {}

    public record StudentDetailDto(
            Student student,
            List<GuardianLinkDto> guardians,
            List<StudentDocument> documents,
            List<Enrollment> enrollments
    ) {}
}
