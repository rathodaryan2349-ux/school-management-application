package com.school.erp.staff;

import com.school.erp.common.FileStorageService;
import com.school.erp.common.PagedResponse;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import com.school.erp.user.Role;
import com.school.erp.user.RoleRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class StaffService {

    private final StaffRepository staffRepository;
    private final StaffAttendanceRepository staffAttendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentRepository studentRepository;
    private final FileStorageService fileStorageService;
    private final PasswordEncoder passwordEncoder;

    public StaffService(StaffRepository staffRepository,
                        StaffAttendanceRepository staffAttendanceRepository,
                        LeaveRequestRepository leaveRequestRepository,
                        UserRepository userRepository,
                        RoleRepository roleRepository,
                        StudentRepository studentRepository,
                        FileStorageService fileStorageService,
                        PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.staffAttendanceRepository = staffAttendanceRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.studentRepository = studentRepository;
        this.fileStorageService = fileStorageService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PagedResponse<StaffProfileDto> listStaff(UUID schoolId, int page, int size) {
        var result = staffRepository.findBySchoolIdAndDeletedAtIsNullOrderByJoiningDateDesc(
                schoolId, PageRequest.of(page, Math.min(size, 100)));
        return PagedResponse.from(result.map(this::toProfileDto));
    }

    @Transactional(readOnly = true)
    public List<StaffProfileDto> listPublicFaculty(UUID schoolId) {
        return staffRepository.findBySchoolIdAndTeacherTrueAndShowOnWebsiteTrueAndDeletedAtIsNull(schoolId)
                .stream().map(this::toProfileDto).toList();
    }

    @Transactional(readOnly = true)
    public List<StaffProfileDto> listTeachers(UUID schoolId) {
        return staffRepository.findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(schoolId)
                .stream().map(this::toProfileDto).toList();
    }

    @Transactional
    public StaffProfileDto createStaff(UUID schoolId, UUID branchId, CreateStaffDto dto) {
        String roleCode = dto.teacher() ? "TEACHER" : (dto.roleCode() == null || dto.roleCode().isBlank() ? "STAFF" : dto.roleCode().toUpperCase());
        Role role = roleRepository.findBySchoolIdAndCode(schoolId, roleCode)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleCode));

        userRepository.findBySchoolIdAndEmailIgnoreCaseAndDeletedAtIsNull(schoolId, dto.email().trim())
                .ifPresent(u -> { throw new BusinessRuleException("Email is already registered"); });

        String empCode = dto.employeeCode() != null && !dto.employeeCode().isBlank()
                ? dto.employeeCode().trim().toUpperCase()
                : "EMP-" + System.currentTimeMillis();

        User user = new User();
        user.setSchoolId(schoolId);
        user.setBranchId(branchId);
        user.setUsername(empCode.toLowerCase());
        user.setEmail(dto.email().trim().toLowerCase());
        user.setPhone(dto.phone());
        user.setFirstName(dto.firstName().trim());
        user.setLastName(dto.lastName() == null ? null : dto.lastName().trim());
        user.setPasswordHash(passwordEncoder.encode(
                dto.password() != null && !dto.password().isBlank() ? dto.password() : "Staff@123"));
        user.setActive(true);
        user.setRoles(Set.of(role));
        User savedUser = userRepository.save(user);

        Staff staff = new Staff();
        staff.setSchoolId(schoolId);
        staff.setBranchId(branchId);
        staff.setUserId(savedUser.getId());
        staff.setDepartmentId(dto.departmentId());
        staff.setEmployeeCode(empCode);
        staff.setDesignation(dto.designation().trim());
        staff.setEmploymentType(dto.employmentType() == null ? "FULL_TIME" : dto.employmentType().toUpperCase());
        staff.setJoiningDate(dto.joiningDate() != null ? dto.joiningDate() : LocalDate.now());
        staff.setQualification(dto.qualification());
        staff.setExperienceYears(dto.experienceYears() != null ? dto.experienceYears() : BigDecimal.ZERO);
        staff.setBio(dto.bio());
        staff.setTeacher(dto.teacher());
        staff.setSubjectsSummary(dto.subjectsSummary());
        staff.setShowOnWebsite(dto.showOnWebsite());
        staff.setStatus("ACTIVE");
        return toProfileDto(staffRepository.save(staff));
    }

    @Transactional
    public StaffProfileDto updateStaff(UUID schoolId, UUID staffId, UpdateStaffDto dto) {
        Staff staff = staffRepository.findById(staffId)
                .filter(s -> s.getSchoolId().equals(schoolId) && s.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found"));
        if (dto.designation() != null) staff.setDesignation(dto.designation());
        if (dto.departmentId() != null) staff.setDepartmentId(dto.departmentId());
        if (dto.qualification() != null) staff.setQualification(dto.qualification());
        if (dto.subjectsSummary() != null) staff.setSubjectsSummary(dto.subjectsSummary());
        if (dto.bio() != null) staff.setBio(dto.bio());
        if (dto.showOnWebsite() != null) staff.setShowOnWebsite(dto.showOnWebsite());
        if (dto.status() != null) staff.setStatus(dto.status().toUpperCase());
        return toProfileDto(staffRepository.save(staff));
    }

    @Transactional
    public StaffAttendance markStaffAttendance(UUID schoolId, UUID markerId, MarkStaffAttendanceDto dto) {
        StaffAttendance record = staffAttendanceRepository.findByStaffIdAndAttendanceDate(dto.staffId(), dto.date())
                .orElseGet(() -> {
                    StaffAttendance sa = new StaffAttendance();
                    sa.setSchoolId(schoolId);
                    sa.setStaffId(dto.staffId());
                    sa.setAttendanceDate(dto.date());
                    return sa;
                });
        record.setStatus(dto.status().toUpperCase());
        record.setCheckInTime(dto.checkInTime());
        record.setCheckOutTime(dto.checkOutTime());
        record.setRemarks(dto.remarks());
        record.setMarkedBy(markerId);
        return staffAttendanceRepository.save(record);
    }

    @Transactional(readOnly = true)
    public List<StaffAttendance> getStaffAttendanceByDate(UUID schoolId, LocalDate date) {
        return staffAttendanceRepository.findBySchoolIdAndAttendanceDateOrderByStaffIdAsc(schoolId, date);
    }

    @Transactional
    public LeaveRequest submitLeaveRequest(UUID schoolId, UUID requesterUserId, SubmitLeaveDto dto) {
        return submitLeaveRequest(schoolId, requesterUserId, dto, null);
    }

    @Transactional
    public LeaveRequest submitLeaveRequest(UUID schoolId, UUID requesterUserId, SubmitLeaveDto dto, MultipartFile attachment) {
        if (dto.endDate().isBefore(dto.startDate())) {
            throw new BusinessRuleException("Leave end date cannot be before start date");
        }
        LeaveRequest req = new LeaveRequest();
        req.setSchoolId(schoolId);
        req.setRequesterUserId(requesterUserId);
        UUID linkedStudentId = dto.studentId();
        if (linkedStudentId == null) {
            linkedStudentId = studentRepository.findByUserIdAndDeletedAtIsNull(requesterUserId)
                    .map(Student::getId)
                    .orElse(null);
        }
        req.setStudentId(linkedStudentId);
        if (linkedStudentId == null) {
            staffRepository.findByUserIdAndDeletedAtIsNull(requesterUserId)
                    .ifPresent(s -> req.setStaffId(s.getId()));
        }
        req.setLeaveType(dto.leaveType() == null ? "SICK" : dto.leaveType().toUpperCase());
        req.setStartDate(dto.startDate());
        req.setEndDate(dto.endDate());
        req.setReason(dto.reason().trim());
        req.setStatus("PENDING");
        if (attachment != null && !attachment.isEmpty()) {
            if (attachment.getSize() > 10L * 1024 * 1024) {
                throw new BusinessRuleException("Supporting document exceeds the 10MB maximum limit");
            }
            var stored = fileStorageService.store(attachment, "leaves/" + requesterUserId);
            req.setAttachmentPath(stored.relativePath());
        }
        return leaveRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public Resource loadLeaveAttachment(UserPrincipal principal, UUID leaveId) {
        LeaveRequest req = leaveRequestRepository.findById(leaveId)
                .filter(l -> l.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found"));
        boolean isReviewer = principal.hasRole("SUPER_ADMIN") || principal.hasRole("SCHOOL_ADMIN")
                || principal.hasRole("PRINCIPAL") || principal.hasRole("HR_MANAGER") || principal.hasRole("TEACHER");
        if (!isReviewer && !req.getRequesterUserId().equals(principal.getUserId())) {
            throw new UnauthorizedAccessException("Not authorized to access this leave attachment");
        }
        if (req.getAttachmentPath() == null || req.getAttachmentPath().isBlank()) {
            throw new ResourceNotFoundException("No attachment found on this leave request");
        }
        return fileStorageService.loadAsResource(req.getAttachmentPath());
    }

    @Transactional(readOnly = true)
    public List<LeaveRequest> listLeaveRequests(UUID schoolId, UUID userId, boolean all) {
        return all
                ? leaveRequestRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId)
                : leaveRequestRepository.findByRequesterUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public LeaveRequest reviewLeaveRequest(UUID schoolId, UUID leaveId, UUID reviewerId, ReviewLeaveDto dto) {
        LeaveRequest req = leaveRequestRepository.findById(leaveId)
                .filter(l -> l.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found"));
        req.setStatus(dto.approved() ? "APPROVED" : "REJECTED");
        req.setReviewedBy(reviewerId);
        req.setReviewRemarks(dto.remarks());
        return leaveRequestRepository.save(req);
    }

    @Transactional
    public void softDeleteStaff(UUID schoolId, UUID staffId) {
        Staff staff = staffRepository.findById(staffId)
                .filter(s -> s.getSchoolId().equals(schoolId) && s.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found"));
        staff.setStatus("RESIGNED");
        staff.setDeletedAt(Instant.now());
        staffRepository.save(staff);
    }

    private StaffProfileDto toProfileDto(Staff s) {
        User u = s.getUserId() == null ? null : userRepository.findById(s.getUserId()).orElse(null);
        return new StaffProfileDto(
                s.getId(), s.getUserId(), s.getDepartmentId(), s.getEmployeeCode(),
                u != null ? u.getFullName() : s.getEmployeeCode(),
                u != null ? u.getEmail() : null,
                u != null ? u.getPhone() : null,
                s.getDesignation(), s.getEmploymentType(), s.getJoiningDate(),
                s.getQualification(), s.getExperienceYears(), s.getBio(),
                s.isTeacher(), s.getSubjectsSummary(), s.isShowOnWebsite(), s.getStatus()
        );
    }

    public record CreateStaffDto(
            String employeeCode,
            @NotBlank String firstName,
            String lastName,
            @NotBlank @Email String email,
            String phone,
            String password,
            UUID departmentId,
            @NotBlank String designation,
            String employmentType,
            LocalDate joiningDate,
            String qualification,
            BigDecimal experienceYears,
            String bio,
            boolean teacher,
            String subjectsSummary,
            boolean showOnWebsite,
            String roleCode
    ) {}

    public record UpdateStaffDto(
            String designation,
            UUID departmentId,
            String qualification,
            String subjectsSummary,
            String bio,
            Boolean showOnWebsite,
            String status
    ) {}

    public record MarkStaffAttendanceDto(
            @NotNull UUID staffId,
            @NotNull LocalDate date,
            @NotBlank String status,
            LocalTime checkInTime,
            LocalTime checkOutTime,
            String remarks
    ) {}

    public record SubmitLeaveDto(
            UUID studentId,
            String leaveType,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            @NotBlank String reason
    ) {}

    public record ReviewLeaveDto(boolean approved, String remarks) {}

    public record StaffProfileDto(
            UUID id, UUID userId, UUID departmentId, String employeeCode,
            String fullName, String email, String phone, String designation,
            String employmentType, LocalDate joiningDate, String qualification,
            BigDecimal experienceYears, String bio, boolean teacher,
            String subjectsSummary, boolean showOnWebsite, String status
    ) {}
}
