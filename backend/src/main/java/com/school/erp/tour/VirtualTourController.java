package com.school.erp.tour;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/v1")
public class VirtualTourController {

    private final VirtualTourService tourService;

    public VirtualTourController(VirtualTourService tourService) {
        this.tourService = tourService;
    }

    @GetMapping("/public/tour/locations")
    public ApiResponse<List<VirtualTourService.TourLocationDto>> listPublicLocations() {
        return ApiResponse.ok(tourService.listPublicLocations());
    }

    @GetMapping("/public/tour/book")
    public ApiResponse<VirtualTourService.PublicBookBundleDto> getPublicBookBundle() {
        return ApiResponse.ok(tourService.getPublicBookBundle());
    }

    @GetMapping("/tour/book-config")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<TourBookConfig> getAdminBookConfig(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(tourService.getAdminBookConfig(principal.getSchoolId()));
    }

    @PutMapping("/tour/book-config")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<TourBookConfig> updateBookConfig(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VirtualTourService.BookConfigDto dto) {
        return ApiResponse.ok("Book settings saved", tourService.saveBookConfig(principal.getSchoolId(), dto));
    }

    @PostMapping(value = "/tour/book-config/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<TourBookConfig> uploadBookCover(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Book cover updated", tourService.uploadBookCover(principal.getSchoolId(), file));
    }

    @GetMapping("/public/tour/media/{filename:.+}")
    public ResponseEntity<Resource> serveTourMedia(@PathVariable String filename) {
        Resource resource = tourService.loadMedia(filename);
        String lower = filename.toLowerCase();
        MediaType type = MediaType.APPLICATION_OCTET_STREAM;
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) type = MediaType.IMAGE_JPEG;
        else if (lower.endsWith(".png")) type = MediaType.IMAGE_PNG;
        else if (lower.endsWith(".webp")) type = MediaType.parseMediaType("image/webp");
        else if (lower.endsWith(".glb")) type = MediaType.parseMediaType("model/gltf-binary");
        else if (lower.endsWith(".gltf")) type = MediaType.parseMediaType("model/gltf+json");

        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .body(resource);
    }

    @GetMapping("/tour/locations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<VirtualTourService.TourLocationDto>> listAdminLocations(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(tourService.listAllAdminLocations(principal.getSchoolId()));
    }

    @PostMapping("/tour/locations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<VirtualTourService.TourLocationDto> createLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody VirtualTourService.LocationRequestDto dto) {
        return ApiResponse.ok("Tour location created", tourService.saveLocation(principal.getSchoolId(), null, dto));
    }

    @PutMapping("/tour/locations/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<VirtualTourService.TourLocationDto> updateLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody VirtualTourService.LocationRequestDto dto) {
        return ApiResponse.ok("Tour location updated", tourService.saveLocation(principal.getSchoolId(), id, dto));
    }

    @PatchMapping("/tour/locations/reorder")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<VirtualTourService.TourLocationDto>> reorderLocations(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody VirtualTourService.ReorderDto dto) {
        return ApiResponse.ok("Tour sequence updated", tourService.reorderLocations(principal.getSchoolId(), dto.orderedIds()));
    }

    @DeleteMapping("/tour/locations/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Void> deleteLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        tourService.deleteLocation(principal.getSchoolId(), id);
        return ApiResponse.ok("Tour location deleted", null);
    }

    @PostMapping(value = "/tour/locations/{id}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<VirtualTourService.TourLocationDto> uploadMedia(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "PRIMARY") String assetRole,
            @RequestParam(required = false) String caption,
            @RequestParam(defaultValue = "WIDE_ANGLE") String aspectType) {
        return ApiResponse.ok("Media uploaded", tourService.uploadMedia(principal.getSchoolId(), id, file, assetRole, caption, aspectType));
    }

    @DeleteMapping("/tour/photos/{photoId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Void> deletePhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID photoId) {
        tourService.deleteGalleryPhoto(principal.getSchoolId(), photoId);
        return ApiResponse.ok("Photo removed", null);
    }

    @PostMapping("/tour/locations/{id}/hotspots")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<TourHotspot> addHotspot(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody VirtualTourService.HotspotRequestDto dto) {
        return ApiResponse.ok("Hotspot added", tourService.addHotspot(principal.getSchoolId(), id, dto));
    }

    @DeleteMapping("/tour/hotspots/{hotspotId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Void> deleteHotspot(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID hotspotId) {
        tourService.deleteHotspot(principal.getSchoolId(), hotspotId);
        return ApiResponse.ok("Hotspot removed", null);
    }
}
