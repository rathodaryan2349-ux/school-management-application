package com.school.erp.cms;

import com.school.erp.common.AppConstants;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class CmsService {

    private final CmsSectionRepository sectionRepository;
    private final CmsArticleRepository articleRepository;
    private final CmsGalleryItemRepository galleryRepository;
    private final CmsTestimonialRepository testimonialRepository;
    private final CmsFaqRepository faqRepository;
    private final CmsJobPostingRepository jobRepository;
    private final SchoolService schoolService;

    public CmsService(CmsSectionRepository sectionRepository,
                      CmsArticleRepository articleRepository,
                      CmsGalleryItemRepository galleryRepository,
                      CmsTestimonialRepository testimonialRepository,
                      CmsFaqRepository faqRepository,
                      CmsJobPostingRepository jobRepository,
                      SchoolService schoolService) {
        this.sectionRepository = sectionRepository;
        this.articleRepository = articleRepository;
        this.galleryRepository = galleryRepository;
        this.testimonialRepository = testimonialRepository;
        this.faqRepository = faqRepository;
        this.jobRepository = jobRepository;
        this.schoolService = schoolService;
    }

    @Cacheable("publicCmsBundle")
    @Transactional(readOnly = true)
    public PublicHomeBundle getPublicBundle() {
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        School school = schoolService.getSchoolProfile(schoolId);
        return new PublicHomeBundle(
                school,
                sectionRepository.findBySchoolIdAndStatusOrderByDisplayOrderAsc(schoolId, "PUBLISHED"),
                articleRepository.findBySchoolIdAndStatusOrderByPublishedAtDesc(schoolId, "PUBLISHED"),
                galleryRepository.findBySchoolIdAndStatusOrderByDisplayOrderAsc(schoolId, "PUBLISHED"),
                testimonialRepository.findBySchoolIdAndStatusOrderByCreatedAtDesc(schoolId, "PUBLISHED"),
                faqRepository.findBySchoolIdAndStatusOrderByDisplayOrderAsc(schoolId, "PUBLISHED"),
                jobRepository.findBySchoolIdAndStatusOrderByCreatedAtDesc(schoolId, "PUBLISHED")
        );
    }

    @Transactional(readOnly = true)
    public List<CmsSection> listAllSections(UUID schoolId) {
        return sectionRepository.findBySchoolIdOrderByDisplayOrderAsc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsSection upsertSection(UUID schoolId, UUID userId, SectionDto dto) {
        CmsSection sec = sectionRepository.findBySchoolIdAndSectionKey(schoolId, dto.sectionKey().trim().toUpperCase())
                .orElseGet(() -> {
                    CmsSection s = new CmsSection();
                    s.setSchoolId(schoolId);
                    s.setSectionKey(dto.sectionKey().trim().toUpperCase());
                    return s;
                });
        sec.setTitle(dto.title().trim());
        sec.setSubtitle(dto.subtitle());
        sec.setBody(dto.body());
        sec.setMediaUrl(dto.mediaUrl());
        sec.setCtaLabel(dto.ctaLabel());
        sec.setCtaUrl(dto.ctaUrl());
        sec.setMetadataJson(dto.metadataJson());
        sec.setStatus(dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase());
        sec.setDisplayOrder(dto.displayOrder());
        sec.setUpdatedBy(userId);
        return sectionRepository.save(sec);
    }

    @Transactional(readOnly = true)
    public List<CmsArticle> listAllArticles(UUID schoolId) {
        return articleRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsArticle saveArticle(UUID schoolId, UUID userId, UUID id, ArticleDto dto) {
        CmsArticle art = id == null ? new CmsArticle() :
                articleRepository.findById(id)
                        .filter(a -> a.getSchoolId().equals(schoolId))
                        .orElseThrow(() -> new ResourceNotFoundException("Article not found"));
        art.setSchoolId(schoolId);
        String slug = dto.slug() != null && !dto.slug().isBlank()
                ? dto.slug().trim().toLowerCase().replaceAll("[^a-z0-9-]+", "-")
                : dto.title().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-") + "-" + Long.toString(System.currentTimeMillis(), 36);
        art.setSlug(slug);
        art.setCategory(dto.category() == null ? "NEWS" : dto.category().toUpperCase());
        art.setTitle(dto.title().trim());
        art.setSummary(dto.summary());
        art.setContent(dto.content().trim());
        art.setCoverImageUrl(dto.coverImageUrl());
        String status = dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase();
        art.setStatus(status);
        if ("PUBLISHED".equals(status) && art.getPublishedAt() == null) {
            art.setPublishedAt(Instant.now());
        }
        art.setAuthorId(userId);
        return articleRepository.save(art);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public void deleteArticle(UUID schoolId, UUID id) {
        CmsArticle art = articleRepository.findById(id)
                .filter(a -> a.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Article not found"));
        art.setStatus("ARCHIVED");
        articleRepository.save(art);
    }

    @Transactional(readOnly = true)
    public List<CmsGalleryItem> listGallery(UUID schoolId) {
        return galleryRepository.findBySchoolIdOrderByDisplayOrderAsc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsGalleryItem addGalleryItem(UUID schoolId, GalleryDto dto) {
        CmsGalleryItem g = new CmsGalleryItem();
        g.setSchoolId(schoolId);
        g.setTitle(dto.title().trim());
        g.setCategory(dto.category() == null ? "CAMPUS" : dto.category().toUpperCase());
        g.setImageUrl(dto.imageUrl().trim());
        g.setCaption(dto.caption());
        g.setStatus(dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase());
        g.setDisplayOrder(dto.displayOrder());
        return galleryRepository.save(g);
    }

    @Transactional(readOnly = true)
    public List<CmsTestimonial> listTestimonials(UUID schoolId) {
        return testimonialRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsTestimonial addTestimonial(UUID schoolId, TestimonialDto dto) {
        CmsTestimonial t = new CmsTestimonial();
        t.setSchoolId(schoolId);
        t.setAuthorName(dto.authorName().trim());
        t.setAuthorRole(dto.authorRole().trim());
        t.setQuote(dto.quote().trim());
        t.setStatus(dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase());
        return testimonialRepository.save(t);
    }

    @Transactional(readOnly = true)
    public List<CmsFaq> listFaqs(UUID schoolId) {
        return faqRepository.findBySchoolIdOrderByDisplayOrderAsc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsFaq addFaq(UUID schoolId, FaqDto dto) {
        CmsFaq f = new CmsFaq();
        f.setSchoolId(schoolId);
        f.setCategory(dto.category() == null ? "ADMISSIONS" : dto.category().toUpperCase());
        f.setQuestion(dto.question().trim());
        f.setAnswer(dto.answer().trim());
        f.setDisplayOrder(dto.displayOrder());
        f.setStatus(dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase());
        return faqRepository.save(f);
    }

    @Transactional(readOnly = true)
    public List<CmsJobPosting> listJobs(UUID schoolId) {
        return jobRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @CacheEvict(value = "publicCmsBundle", allEntries = true)
    @Transactional
    public CmsJobPosting addJob(UUID schoolId, JobDto dto) {
        CmsJobPosting j = new CmsJobPosting();
        j.setSchoolId(schoolId);
        j.setTitle(dto.title().trim());
        j.setDepartment(dto.department().trim());
        j.setEmploymentType(dto.employmentType() == null ? "FULL_TIME" : dto.employmentType().toUpperCase());
        j.setLocation(dto.location());
        j.setDescription(dto.description().trim());
        j.setRequirements(dto.requirements());
        j.setClosingDate(dto.closingDate());
        j.setStatus(dto.status() == null ? "PUBLISHED" : dto.status().toUpperCase());
        return jobRepository.save(j);
    }

    public record PublicHomeBundle(
            School school,
            List<CmsSection> sections,
            List<CmsArticle> articles,
            List<CmsGalleryItem> gallery,
            List<CmsTestimonial> testimonials,
            List<CmsFaq> faqs,
            List<CmsJobPosting> jobs
    ) {}

    public record SectionDto(@NotBlank String sectionKey, @NotBlank String title, String subtitle, String body, String mediaUrl, String ctaLabel, String ctaUrl, String metadataJson, String status, int displayOrder) {}
    public record ArticleDto(String slug, String category, @NotBlank String title, String summary, @NotBlank String content, String coverImageUrl, String status) {}
    public record GalleryDto(@NotBlank String title, String category, @NotBlank String imageUrl, String caption, String status, int displayOrder) {}
    public record TestimonialDto(@NotBlank String authorName, @NotBlank String authorRole, @NotBlank String quote, String status) {}
    public record FaqDto(String category, @NotBlank String question, @NotBlank String answer, int displayOrder, String status) {}
    public record JobDto(@NotBlank String title, @NotBlank String department, String employmentType, String location, @NotBlank String description, String requirements, LocalDate closingDate, String status) {}
}
