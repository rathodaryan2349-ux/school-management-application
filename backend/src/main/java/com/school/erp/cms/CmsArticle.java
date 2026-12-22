package com.school.erp.cms;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cms_articles")
public class CmsArticle extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(nullable = false, length = 160)
    private String slug;
    @Column(nullable = false, length = 40)
    private String category = "NEWS";
    @Column(nullable = false, length = 220)
    private String title;
    @Column(length = 500)
    private String summary;
    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;
    @Column(name = "cover_image_url", length = 500)
    private String coverImageUrl;
    @Column(nullable = false, length = 20)
    private String status = "PUBLISHED";
    @Column(name = "published_at")
    private Instant publishedAt;
    @Column(name = "author_id")
    private UUID authorId;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }
    public UUID getAuthorId() { return authorId; }
    public void setAuthorId(UUID authorId) { this.authorId = authorId; }
}
