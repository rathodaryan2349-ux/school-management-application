package com.school.erp.events;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "school_events")
public class SchoolEvent extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(nullable = false, length = 200)
    private String title;
    @Column(name = "event_type", nullable = false, length = 40)
    private String eventType = "ACADEMIC";
    @Column(columnDefinition = "TEXT")
    private String description;
    @Column(name = "start_datetime", nullable = false)
    private Instant startDatetime;
    @Column(name = "end_datetime")
    private Instant endDatetime;
    @Column(length = 160)
    private String venue;
    @Column(name = "is_public", nullable = false)
    private boolean publicEvent = true;
    @Column(name = "registration_required", nullable = false)
    private boolean registrationRequired = false;
    @Column(name = "created_by")
    private UUID createdBy;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Instant getStartDatetime() { return startDatetime; }
    public void setStartDatetime(Instant startDatetime) { this.startDatetime = startDatetime; }
    public Instant getEndDatetime() { return endDatetime; }
    public void setEndDatetime(Instant endDatetime) { this.endDatetime = endDatetime; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public boolean isPublicEvent() { return publicEvent; }
    public void setPublicEvent(boolean publicEvent) { this.publicEvent = publicEvent; }
    public boolean isRegistrationRequired() { return registrationRequired; }
    public void setRegistrationRequired(boolean registrationRequired) { this.registrationRequired = registrationRequired; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
}
