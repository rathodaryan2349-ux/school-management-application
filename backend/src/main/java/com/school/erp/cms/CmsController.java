package com.school.erp.cms;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class CmsController {

    private final CmsService cmsService;

    public CmsController(CmsService cmsService) {
        this.cmsService = cmsService;
    }

    @GetMapping("/public/cms/bundle")
    public ApiResponse<CmsService.PublicHomeBundle> publicBundle() {
        return ApiResponse.ok(cmsService.getPublicBundle());
    }

    @GetMapping("/cms/sections")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<CmsSection>> listSections(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listAllSections(principal.getSchoolId()));
    }

    @PutMapping("/cms/sections")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsSection> upsertSection(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.SectionDto dto) {
        return ApiResponse.ok("CMS section saved", cmsService.upsertSection(principal.getSchoolId(), principal.getUserId(), dto));
    }

    @GetMapping("/cms/articles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<CmsArticle>> listArticles(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listAllArticles(principal.getSchoolId()));
    }

    @PostMapping("/cms/articles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsArticle> createArticle(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.ArticleDto dto) {
        return ApiResponse.ok("Article saved", cmsService.saveArticle(principal.getSchoolId(), principal.getUserId(), null, dto));
    }

    @PutMapping("/cms/articles/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsArticle> updateArticle(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody CmsService.ArticleDto dto) {
        return ApiResponse.ok("Article updated", cmsService.saveArticle(principal.getSchoolId(), principal.getUserId(), id, dto));
    }

    @DeleteMapping("/cms/articles/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Void> archiveArticle(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        cmsService.deleteArticle(principal.getSchoolId(), id);
        return ApiResponse.ok("Article archived", null);
    }

    @GetMapping("/cms/gallery")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<List<CmsGalleryItem>> listGallery(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listGallery(principal.getSchoolId()));
    }

    @PostMapping("/cms/gallery")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsGalleryItem> addGallery(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.GalleryDto dto) {
        return ApiResponse.ok("Gallery item added", cmsService.addGalleryItem(principal.getSchoolId(), dto));
    }

    @GetMapping("/cms/testimonials")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<List<CmsTestimonial>> listTestimonials(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listTestimonials(principal.getSchoolId()));
    }

    @PostMapping("/cms/testimonials")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsTestimonial> addTestimonial(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.TestimonialDto dto) {
        return ApiResponse.ok("Testimonial added", cmsService.addTestimonial(principal.getSchoolId(), dto));
    }

    @GetMapping("/cms/faqs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<List<CmsFaq>> listFaqs(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listFaqs(principal.getSchoolId()));
    }

    @PostMapping("/cms/faqs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<CmsFaq> addFaq(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.FaqDto dto) {
        return ApiResponse.ok("FAQ added", cmsService.addFaq(principal.getSchoolId(), dto));
    }

    @GetMapping("/cms/jobs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<List<CmsJobPosting>> listJobs(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(cmsService.listJobs(principal.getSchoolId()));
    }

    @PostMapping("/cms/jobs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<CmsJobPosting> addJob(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CmsService.JobDto dto) {
        return ApiResponse.ok("Job posting created", cmsService.addJob(principal.getSchoolId(), dto));
    }
}
