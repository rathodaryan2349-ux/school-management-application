package com.school.erp.events;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.communication.ParentMobileAlertService;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class EventController {

    private final SchoolEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final ParentMobileAlertService parentMobileAlertService;

    public EventController(SchoolEventRepository eventRepository,
                           EventRegistrationRepository registrationRepository,
                           ParentMobileAlertService parentMobileAlertService) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.parentMobileAlertService = parentMobileAlertService;
    }

    @GetMapping("/public/events")
    public ApiResponse<List<SchoolEvent>> publicEvents() {
        return ApiResponse.ok(eventRepository.findBySchoolIdAndPublicEventTrueOrderByStartDatetimeAsc(
                AppConstants.DEFAULT_SCHOOL_ID));
    }

    @GetMapping("/events")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<SchoolEvent>> listEvents(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(eventRepository.findBySchoolIdOrderByStartDatetimeAsc(principal.getSchoolId()));
    }

    @PostMapping("/events")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<SchoolEvent> createEvent(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody EventDto dto) {
        SchoolEvent ev = new SchoolEvent();
        ev.setSchoolId(principal.getSchoolId());
        ev.setTitle(dto.title().trim());
        ev.setEventType(dto.eventType() == null ? "ACADEMIC" : dto.eventType().toUpperCase());
        ev.setDescription(dto.description());
        ev.setStartDatetime(dto.startDatetime());
        ev.setEndDatetime(dto.endDatetime());
        ev.setVenue(dto.venue());
        ev.setPublicEvent(dto.publicEvent());
        ev.setRegistrationRequired(dto.registrationRequired());
        ev.setCreatedBy(principal.getUserId());
        SchoolEvent saved = eventRepository.save(ev);
        if ("HOLIDAY".equalsIgnoreCase(saved.getEventType())) {
            parentMobileAlertService.sendHolidayMessagesForEvent(saved, "DECLARED");
        }
        return ApiResponse.ok("Event created", saved);
    }

    @PostMapping("/events/{id}/register")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<EventRegistration> register(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        eventRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Event not found"));
        EventRegistration reg = registrationRepository.findByEventIdAndUserId(id, principal.getUserId())
                .orElseGet(() -> {
                    EventRegistration r = new EventRegistration();
                    r.setEventId(id);
                    r.setUserId(principal.getUserId());
                    return registrationRepository.save(r);
                });
        return ApiResponse.ok("Registered for event", reg);
    }

    public record EventDto(@NotBlank String title, String eventType, String description, @NotNull Instant startDatetime, Instant endDatetime, String venue, boolean publicEvent, boolean registrationRequired) {}
}
