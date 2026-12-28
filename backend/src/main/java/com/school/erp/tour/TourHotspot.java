package com.school.erp.tour;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "tour_hotspots")
public class TourHotspot {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "location_id", nullable = false)
    private UUID locationId;

    @Column(name = "target_location_id")
    private UUID targetLocationId;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "hotspot_type", nullable = false, length = 30)
    private String hotspotType = "NAVIGATE";

    @Column(name = "pos_x", nullable = false)
    private double posX = 50.0;

    @Column(name = "pos_y", nullable = false)
    private double posY = 50.0;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @PrePersist
    protected void prePersist() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getLocationId() { return locationId; }
    public void setLocationId(UUID locationId) { this.locationId = locationId; }
    public UUID getTargetLocationId() { return targetLocationId; }
    public void setTargetLocationId(UUID targetLocationId) { this.targetLocationId = targetLocationId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getHotspotType() { return hotspotType; }
    public void setHotspotType(String hotspotType) { this.hotspotType = hotspotType; }
    public double getPosX() { return posX; }
    public void setPosX(double posX) { this.posX = posX; }
    public double getPosY() { return posY; }
    public void setPosY(double posY) { this.posY = posY; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
