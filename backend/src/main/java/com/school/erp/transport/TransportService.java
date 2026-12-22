package com.school.erp.transport;

import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class TransportService {

    private final VehicleRepository vehicleRepository;
    private final TransportRouteRepository routeRepository;
    private final TransportStopRepository stopRepository;
    private final StudentTransportAllocationRepository allocationRepository;
    private final SecurityGuard securityGuard;

    public TransportService(VehicleRepository vehicleRepository,
                            TransportRouteRepository routeRepository,
                            TransportStopRepository stopRepository,
                            StudentTransportAllocationRepository allocationRepository,
                            SecurityGuard securityGuard) {
        this.vehicleRepository = vehicleRepository;
        this.routeRepository = routeRepository;
        this.stopRepository = stopRepository;
        this.allocationRepository = allocationRepository;
        this.securityGuard = securityGuard;
    }

    @Transactional(readOnly = true)
    public List<Vehicle> listVehicles(UUID schoolId) {
        return vehicleRepository.findBySchoolIdOrderByRegistrationNumberAsc(schoolId);
    }

    @Transactional
    public Vehicle createVehicle(UUID schoolId, VehicleDto dto) {
        Vehicle v = new Vehicle();
        v.setSchoolId(schoolId);
        v.setRegistrationNumber(dto.registrationNumber().trim().toUpperCase());
        v.setVehicleType(dto.vehicleType() == null ? "BUS" : dto.vehicleType().toUpperCase());
        v.setCapacity(dto.capacity());
        v.setDriverName(dto.driverName().trim());
        v.setDriverPhone(dto.driverPhone().trim());
        v.setDriverLicense(dto.driverLicense());
        v.setConductorName(dto.conductorName());
        v.setConductorPhone(dto.conductorPhone());
        v.setInsuranceExpiry(dto.insuranceExpiry());
        v.setFitnessExpiry(dto.fitnessExpiry());
        v.setGpsDeviceId(dto.gpsDeviceId());
        return vehicleRepository.save(v);
    }

    @Transactional(readOnly = true)
    public List<TransportRoute> listRoutes(UUID schoolId) {
        return routeRepository.findBySchoolIdAndActiveTrueOrderByRouteCodeAsc(schoolId);
    }

    @Transactional
    public TransportRoute createRoute(UUID schoolId, RouteDto dto) {
        TransportRoute r = new TransportRoute();
        r.setSchoolId(schoolId);
        r.setVehicleId(dto.vehicleId());
        r.setRouteCode(dto.routeCode().trim().toUpperCase());
        r.setRouteName(dto.routeName().trim());
        r.setMonthlyFee(dto.monthlyFee() != null ? dto.monthlyFee() : BigDecimal.ZERO);
        return routeRepository.save(r);
    }

    @Transactional(readOnly = true)
    public List<TransportStop> listStops(UUID routeId) {
        return stopRepository.findByRouteIdOrderByStopOrderAsc(routeId);
    }

    @Transactional
    public TransportStop addStop(UUID routeId, StopDto dto) {
        routeRepository.findById(routeId)
                .orElseThrow(() -> new ResourceNotFoundException("Route not found"));
        TransportStop stop = new TransportStop();
        stop.setRouteId(routeId);
        stop.setStopName(dto.stopName().trim());
        stop.setStopOrder(dto.stopOrder());
        stop.setPickupTime(dto.pickupTime());
        stop.setDropTime(dto.dropTime());
        stop.setLatitude(dto.latitude());
        stop.setLongitude(dto.longitude());
        return stopRepository.save(stop);
    }

    @Transactional
    public StudentTransportAllocation allocateStudent(UUID schoolId, AllocationDto dto) {
        allocationRepository.findByStudentIdAndActiveTrue(dto.studentId()).ifPresent(existing -> {
            existing.setActive(false);
            allocationRepository.save(existing);
        });
        StudentTransportAllocation alloc = new StudentTransportAllocation();
        alloc.setSchoolId(schoolId);
        alloc.setStudentId(dto.studentId());
        alloc.setRouteId(dto.routeId());
        alloc.setStopId(dto.stopId());
        alloc.setActive(true);
        return allocationRepository.save(alloc);
    }

    @Transactional(readOnly = true)
    public List<StudentTransportAllocation> listAllocations(UserPrincipal principal, UUID studentId) {
        if (studentId != null) {
            if (!securityGuard.canAccessStudent(principal, studentId)) {
                throw new UnauthorizedAccessException("Not authorized");
            }
            return allocationRepository.findByStudentIdAndActiveTrue(studentId).map(List::of).orElse(List.of());
        }
        if (principal.hasRole("STUDENT") || principal.hasRole("PARENT")) {
            return securityGuard.getLinkedStudentIds(principal).stream()
                    .flatMap(id -> allocationRepository.findByStudentIdAndActiveTrue(id).stream())
                    .toList();
        }
        return allocationRepository.findBySchoolIdAndActiveTrue(principal.getSchoolId());
    }

    public record VehicleDto(@NotBlank String registrationNumber, String vehicleType, @Min(1) int capacity, @NotBlank String driverName, @NotBlank String driverPhone, String driverLicense, String conductorName, String conductorPhone, LocalDate insuranceExpiry, LocalDate fitnessExpiry, String gpsDeviceId) {}
    public record RouteDto(UUID vehicleId, @NotBlank String routeCode, @NotBlank String routeName, BigDecimal monthlyFee) {}
    public record StopDto(@NotBlank String stopName, @Min(1) int stopOrder, LocalTime pickupTime, LocalTime dropTime, BigDecimal latitude, BigDecimal longitude) {}
    public record AllocationDto(@NotNull UUID studentId, @NotNull UUID routeId, UUID stopId) {}
}
