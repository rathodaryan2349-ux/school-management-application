package com.school.erp.security;

import com.school.erp.academic.ClassSubjectRepository;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.student.Guardian;
import com.school.erp.student.GuardianRepository;
import com.school.erp.student.Student;
import com.school.erp.student.StudentGuardianRepository;
import com.school.erp.student.StudentRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component("securityGuard")
public class SecurityGuard {

    private final StudentRepository studentRepository;
    private final GuardianRepository guardianRepository;
    private final StudentGuardianRepository studentGuardianRepository;
    private final StaffRepository staffRepository;
    private final ClassSubjectRepository classSubjectRepository;

    public SecurityGuard(StudentRepository studentRepository,
                         GuardianRepository guardianRepository,
                         StudentGuardianRepository studentGuardianRepository,
                         StaffRepository staffRepository,
                         ClassSubjectRepository classSubjectRepository) {
        this.studentRepository = studentRepository;
        this.guardianRepository = guardianRepository;
        this.studentGuardianRepository = studentGuardianRepository;
        this.staffRepository = staffRepository;
        this.classSubjectRepository = classSubjectRepository;
    }

    public boolean isAdminOrExecutive(UserPrincipal principal) {
        return principal != null && (
                principal.hasRole("SUPER_ADMIN") ||
                principal.hasRole("SCHOOL_ADMIN") ||
                principal.hasRole("PRINCIPAL"));
    }

    public boolean canAccessStudent(UserPrincipal principal, UUID studentId) {
        if (principal == null || studentId == null) {
            return false;
        }
        if (isAdminOrExecutive(principal) || principal.hasRole("ACCOUNTANT") || principal.hasRole("RECEPTIONIST")) {
            return studentRepository.findById(studentId)
                    .map(s -> s.getSchoolId().equals(principal.getSchoolId()) && s.getDeletedAt() == null)
                    .orElse(false);
        }
        Student student = studentRepository.findById(studentId)
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()) && s.getDeletedAt() == null)
                .orElse(null);
        if (student == null) {
            return false;
        }
        if (principal.hasRole("STUDENT") && principal.getUserId().equals(student.getUserId())) {
            return true;
        }
        if (principal.hasRole("PARENT")) {
            Guardian guardian = guardianRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId()).orElse(null);
            if (guardian != null && studentGuardianRepository.existsByStudentIdAndGuardianId(studentId, guardian.getId())) {
                return true;
            }
        }
        if (principal.hasRole("TEACHER") && student.getCurrentClassId() != null) {
            Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId()).orElse(null);
            if (teacher != null && classSubjectRepository.existsByTeacherIdAndClassId(teacher.getId(), student.getCurrentClassId())) {
                return true;
            }
        }
        return false;
    }

    public boolean canAccessClass(UserPrincipal principal, UUID classId) {
        if (principal == null || classId == null) {
            return false;
        }
        if (isAdminOrExecutive(principal)) {
            return true;
        }
        if (principal.hasRole("TEACHER")) {
            Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId()).orElse(null);
            return teacher != null && classSubjectRepository.existsByTeacherIdAndClassId(teacher.getId(), classId);
        }
        if (principal.hasRole("STUDENT")) {
            return studentRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                    .map(s -> classId.equals(s.getCurrentClassId()))
                    .orElse(false);
        }
        if (principal.hasRole("PARENT")) {
            return getLinkedStudentIds(principal).stream()
                    .anyMatch(sid -> studentRepository.findById(sid)
                            .map(s -> classId.equals(s.getCurrentClassId()))
                            .orElse(false));
        }
        return false;
    }

    public boolean isStudentOnly(UserPrincipal principal) {
        return principal != null
                && principal.hasRole("STUDENT")
                && !isAdminOrExecutive(principal)
                && !principal.hasRole("TEACHER")
                && !principal.hasRole("PARENT")
                && !principal.hasRole("ACCOUNTANT")
                && !principal.hasRole("HR_MANAGER")
                && !principal.hasRole("LIBRARIAN")
                && !principal.hasRole("RECEPTIONIST")
                && !principal.hasRole("TRANSPORT_MANAGER");
    }

    public Optional<Student> findStudentByPrincipal(UserPrincipal principal) {
        if (principal == null) return Optional.empty();
        return studentRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()));
    }

    public Student requireStudentByPrincipal(UserPrincipal principal) {
        return findStudentByPrincipal(principal)
                .orElseThrow(() -> new UnauthorizedAccessException("Linked student profile required"));
    }

    public boolean isTeacherOnly(UserPrincipal principal) {
        return principal != null
                && principal.hasRole("TEACHER")
                && !isAdminOrExecutive(principal);
    }

    public Staff requireTeacherStaff(UserPrincipal principal) {
        if (principal == null) {
            throw new UnauthorizedAccessException("Authentication required");
        }
        return staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new UnauthorizedAccessException("Linked teacher staff profile required"));
    }

    public List<UUID> getTeacherAssignedClassIds(UserPrincipal principal) {
        if (principal == null) return List.of();
        return staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .map(t -> classSubjectRepository.findBySchoolIdAndTeacherId(principal.getSchoolId(), t.getId())
                        .stream().map(cs -> cs.getClassId()).distinct().toList())
                .orElse(List.of());
    }

    public boolean canAccessSubjectForClass(UserPrincipal principal, UUID classId, UUID subjectId) {
        if (principal == null || classId == null) return false;
        if (isAdminOrExecutive(principal)) return true;
        if (!principal.hasRole("TEACHER")) return false;
        Staff teacher = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId()).orElse(null);
        if (teacher == null) return false;
        if (subjectId == null) {
            return classSubjectRepository.existsByTeacherIdAndClassId(teacher.getId(), classId);
        }
        return classSubjectRepository.findBySchoolIdAndTeacherId(principal.getSchoolId(), teacher.getId())
                .stream()
                .anyMatch(cs -> classId.equals(cs.getClassId()) && subjectId.equals(cs.getSubjectId()));
    }

    public List<UUID> getLinkedStudentIds(UserPrincipal principal) {
        if (principal == null) {
            return List.of();
        }
        if (principal.hasRole("STUDENT")) {
            return studentRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                    .map(s -> List.of(s.getId()))
                    .orElse(List.of());
        }
        if (principal.hasRole("PARENT")) {
            return guardianRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                    .map(g -> studentGuardianRepository.findByGuardianId(g.getId())
                            .stream().map(sg -> sg.getStudentId()).toList())
                    .orElse(List.of());
        }
        return List.of();
    }
}
