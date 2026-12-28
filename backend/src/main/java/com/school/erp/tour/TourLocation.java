package com.school.erp.tour;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "tour_locations")
public class TourLocation extends BaseEntity {

    @Column(name = "school_id", nullable = false)
    private UUID schoolId;

    @Column(nullable = false, length = 80)
    private String slug;

    @Column(nullable = false, length = 140)
    private String name;

    @Column(length = 220)
    private String subtitle;

    @Column(name = "short_description", nullable = false, columnDefinition = "TEXT")
    private String shortDescription;

    @Column(name = "facilities_json", nullable = false, columnDefinition = "TEXT")
    private String facilitiesJson = "[]";

    @Column(name = "media_mode", nullable = false, length = 30)
    private String mediaMode = "PHOTO";

    @Column(name = "primary_image_url", length = 500)
    private String primaryImageUrl;

    @Column(name = "panorama_url", length = 500)
    private String panoramaUrl;

    @Column(name = "model_url", length = 500)
    private String modelUrl;

    @Column(name = "is_demo_asset", nullable = false)
    private boolean demoAsset = true;

    @Column(nullable = false)
    private boolean published = true;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }
    public String getShortDescription() { return shortDescription; }
    public void setShortDescription(String shortDescription) { this.shortDescription = shortDescription; }
    public String getFacilitiesJson() { return facilitiesJson; }
    public void setFacilitiesJson(String facilitiesJson) { this.facilitiesJson = facilitiesJson; }
    public String getMediaMode() { return mediaMode; }
    public void setMediaMode(String mediaMode) { this.mediaMode = mediaMode; }
    public String getPrimaryImageUrl() { return primaryImageUrl; }
    public void setPrimaryImageUrl(String primaryImageUrl) { this.primaryImageUrl = primaryImageUrl; }
    public String getPanoramaUrl() { return panoramaUrl; }
    public void setPanoramaUrl(String panoramaUrl) { this.panoramaUrl = panoramaUrl; }
    public String getModelUrl() { return modelUrl; }
    public void setModelUrl(String modelUrl) { this.modelUrl = modelUrl; }
    public boolean isDemoAsset() { return demoAsset; }
    public void setDemoAsset(boolean demoAsset) { this.demoAsset = demoAsset; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
