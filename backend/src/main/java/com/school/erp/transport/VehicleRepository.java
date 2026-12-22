package com.school.erp.transport;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {
    List<Vehicle> findBySchoolIdOrderByRegistrationNumberAsc(UUID schoolId);
}
