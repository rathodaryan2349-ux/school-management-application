package com.school.erp.communication;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.events.SchoolEvent;
import com.school.erp.events.SchoolEventRepository;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class CommunicationController {

    private final CommunicationService communicationService;
    private final ParentMobileAlertService parentMobileAlertService;
    private final SchoolEventRepository schoolEventRepository;

    public CommunicationController(CommunicationService communicationService,
                                   ParentMobileAlertService parentMobileAlertService,
                                   SchoolEventRepository schoolEventRepository) {
        this.communicationService = communicationService;
        this.parentMobileAlertService = parentMobileAlertService;
        this.schoolEventRepository = schoolEventRepository;
    }

    @GetMapping("/public/announcements")
    public ApiResponse<List<Announcement>> publicAnnouncements() {
        return ApiResponse.ok(communicationService.listAnnouncements(AppConstants.DEFAULT_SCHOOL_ID)
                .stream().filter(a -> "ALL".equals(a.getAudienceRole())).toList());
    }

    @GetMapping("/announcements")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Announcement>> listAnnouncements(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(communicationService.listAnnouncements(principal.getSchoolId()));
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER','RECEPTIONIST')")
    public ApiResponse<Announcement> publishAnnouncement(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CommunicationService.AnnouncementDto dto) {
        return ApiResponse.ok("Announcement published", communicationService.publishAnnouncement(principal, dto));
    }

    @GetMapping("/notifications")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Notification>> myNotifications(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(communicationService.myNotifications(principal.getUserId()));
    }

    @PatchMapping("/notifications/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> markRead(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        communicationService.markNotificationRead(principal.getUserId(), id);
        return ApiResponse.ok("Notification marked read", null);
    }

    @PatchMapping("/notifications/read-all")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Integer> markAllRead(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok("Notifications marked read",
                communicationService.markAllNotificationsRead(principal.getUserId()));
    }

    @GetMapping("/messages")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Message>> myMessages(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(communicationService.myMessages(principal.getUserId()));
    }

    @PatchMapping("/messages/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> markMessageRead(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        communicationService.markMessageRead(principal.getUserId(), id);
        return ApiResponse.ok("Message marked read", null);
    }

    @PostMapping("/messages")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Message> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CommunicationService.MessageDto dto) {
        return ApiResponse.ok("Message sent", communicationService.sendMessage(principal, dto));
    }

    @GetMapping("/communications/parent-mobile-messages")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','RECEPTIONIST','TEACHER','PARENT')")
    public ApiResponse<List<ParentMobileMessage>> listParentMobileMessages(@AuthenticationPrincipal UserPrincipal principal) {
        boolean isStaffViewer = java.util.stream.Stream.of(
                "SUPER_ADMIN", "SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "RECEPTIONIST", "TEACHER"
        ).anyMatch(principal::hasRole);
        if (isStaffViewer) {
            return ApiResponse.ok(parentMobileAlertService.listMessagesForSchool(principal.getSchoolId()));
        }
        return ApiResponse.ok(parentMobileAlertService.listMessagesForGuardianUser(principal.getUserId()));
    }

    @PostMapping("/communications/alerts/run-fee-due")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT')")
    public ApiResponse<List<ParentMobileMessage>> runFeeDueAlertsNow(@AuthenticationPrincipal UserPrincipal principal) {
        List<ParentMobileMessage> dispatched = parentMobileAlertService.sendFeeDueRemindersForSchool(principal.getSchoolId());
        return ApiResponse.ok(
                "Fee due-date check completed (" + dispatched.size() + " parent mobile alerts dispatched)",
                dispatched);
    }

    @PostMapping("/communications/alerts/send-holiday")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER','RECEPTIONIST')")
    public ApiResponse<HolidayAlertResult> declareHolidayAndAlertParents(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody HolidayAlertRequest req) {
        Instant start = req.holidayDate().atTime(8, 0).atZone(ZoneId.systemDefault()).toInstant();
        Instant end = req.holidayDate().atTime(17, 0).atZone(ZoneId.systemDefault()).toInstant();

        SchoolEvent holiday = new SchoolEvent();
        holiday.setSchoolId(principal.getSchoolId());
        holiday.setTitle(req.title().trim());
        holiday.setEventType("HOLIDAY");
        holiday.setDescription(req.description());
        holiday.setStartDatetime(start);
        holiday.setEndDatetime(end);
        holiday.setVenue("All Campuses");
        holiday.setPublicEvent(true);
        holiday.setRegistrationRequired(false);
        holiday.setCreatedBy(principal.getUserId());
        SchoolEvent saved = schoolEventRepository.save(holiday);

        List<ParentMobileMessage> sent = parentMobileAlertService.sendHolidayMessagesForEvent(saved, "DECLARED");
        return ApiResponse.ok(
                "Holiday declared and personal mobile messages sent to " + sent.size() + " parent(s)",
                new HolidayAlertResult(saved, sent));
    }

    public record HolidayAlertRequest(@NotBlank String title, @NotNull LocalDate holidayDate, String description) {}
    public record HolidayAlertResult(SchoolEvent event, List<ParentMobileMessage> dispatchedMessages) {}
}
