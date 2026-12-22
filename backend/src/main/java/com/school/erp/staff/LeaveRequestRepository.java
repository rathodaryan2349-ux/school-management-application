package com.school.erp.staff;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID> {
    List<LeaveRequest> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
    List<LeaveRequest> findByRequesterUserIdOrderByCreatedAtDesc(UUID requesterUserId);
    List<LeaveRequest> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    long countBySchoolIdAndStatus(UUID schoolId, String status);
}
