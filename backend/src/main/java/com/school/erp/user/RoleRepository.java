package com.school.erp.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {
    List<Role> findBySchoolIdOrderByNameAsc(UUID schoolId);
    Optional<Role> findBySchoolIdAndCode(UUID schoolId, String code);
}
