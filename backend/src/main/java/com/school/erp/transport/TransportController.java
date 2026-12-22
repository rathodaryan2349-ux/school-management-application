package com.school.erp.transport;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/transport")
public class TransportController {

    private final TransportService transportService;

    public TransportController(TransportService transportService) {
        this.transportService = transportService;
    }

    @GetMapping("/vehicles")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Vehicle>> listVehicles(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(transportService.listVehicles(principal.getSchoolId()));
    }

    @PostMapping("/vehicles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TRANSPORT_MANAGER')")
    public ApiResponse<Vehicle> createVehicle(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TransportService.VehicleDto dto) {
        return ApiResponse.ok("Vehicle registered", transportService.createVehicle(principal.getSchoolId(), dto));
    }

    @GetMapping("/routes")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<TransportRoute>> listRoutes(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(transportService.listRoutes(principal.getSchoolId()));
    }

    @PostMapping("/routes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TRANSPORT_MANAGER')")
    public ApiResponse<TransportRoute> createRoute(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TransportService.RouteDto dto) {
        return ApiResponse.ok("Route created", transportService.createRoute(principal.getSchoolId(), dto));
    }

    @GetMapping("/routes/{routeId}/stops")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<TransportStop>> listStops(@PathVariable UUID routeId) {
        return ApiResponse.ok(transportService.listStops(routeId));
    }

    @PostMapping("/routes/{routeId}/stops")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TRANSPORT_MANAGER')")
    public ApiResponse<TransportStop> addStop(
            @PathVariable UUID routeId,
            @Valid @RequestBody TransportService.StopDto dto) {
        return ApiResponse.ok("Stop added", transportService.addStop(routeId, dto));
    }

    @GetMapping("/allocations")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<StudentTransportAllocation>> listAllocations(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID studentId) {
        return ApiResponse.ok(transportService.listAllocations(principal, studentId));
    }

    @PostMapping("/allocations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TRANSPORT_MANAGER')")
    public ApiResponse<StudentTransportAllocation> allocateStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TransportService.AllocationDto dto) {
        return ApiResponse.ok("Student allocated to route",
                transportService.allocateStudent(principal.getSchoolId(), dto));
    }
}
