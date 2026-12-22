package com.school.erp.transport;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface TransportStopRepository extends JpaRepository<TransportStop, UUID> {
    List<TransportStop> findByRouteIdOrderByStopOrderAsc(UUID routeId);
}
