package com.school.erp.tour;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.school.erp.common.AppConstants;
import com.school.erp.common.FileStorageService;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import jakarta.validation.constraints.NotBlank;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class VirtualTourService {

    private static final Set<String> PHOTO_EXTS = Set.of("jpg", "jpeg", "png", "webp");
    private static final Set<String> MODEL_EXTS = Set.of("glb", "gltf");

    private final TourLocationRepository locationRepository;
    private final TourLocationPhotoRepository photoRepository;
    private final TourHotspotRepository hotspotRepository;
    private final TourBookConfigRepository bookConfigRepository;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper;

    public VirtualTourService(TourLocationRepository locationRepository,
                              TourLocationPhotoRepository photoRepository,
                              TourHotspotRepository hotspotRepository,
                              TourBookConfigRepository bookConfigRepository,
                              FileStorageService fileStorageService,
                              ObjectMapper objectMapper) {
        this.locationRepository = locationRepository;
        this.photoRepository = photoRepository;
        this.hotspotRepository = hotspotRepository;
        this.bookConfigRepository = bookConfigRepository;
        this.fileStorageService = fileStorageService;
        this.objectMapper = objectMapper;
    }

    @Cacheable("publicTourLocations")
    @Transactional(readOnly = true)
    public List<TourLocationDto> listPublicLocations() {
        List<TourLocation> locations = locationRepository
                .findBySchoolIdAndPublishedTrueOrderBySortOrderAscCreatedAtAsc(AppConstants.DEFAULT_SCHOOL_ID);
        return enrichLocations(locations);
    }

    @Transactional(readOnly = true)
    public PublicBookBundleDto getPublicBookBundle() {
        TourBookConfig cfg = bookConfigRepository.findBySchoolId(AppConstants.DEFAULT_SCHOOL_ID)
                .orElseGet(() -> defaultBookConfig(AppConstants.DEFAULT_SCHOOL_ID));
        if (!cfg.isPublished()) {
            return new PublicBookBundleDto(cfg, List.of());
        }
        return new PublicBookBundleDto(cfg, listPublicLocations());
    }

    @Transactional(readOnly = true)
    public TourBookConfig getAdminBookConfig(UUID schoolId) {
        return bookConfigRepository.findBySchoolId(schoolId)
                .orElseGet(() -> defaultBookConfig(schoolId));
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public TourBookConfig saveBookConfig(UUID schoolId, BookConfigDto dto) {
        TourBookConfig cfg = bookConfigRepository.findBySchoolId(schoolId)
                .orElseGet(() -> defaultBookConfig(schoolId));
        cfg.setSchoolId(schoolId);
        cfg.setBookTitle(dto.bookTitle().trim());
        cfg.setBookSubtitle(dto.bookSubtitle().trim());
        if (dto.coverImageUrl() != null) {
            cfg.setCoverImageUrl(dto.coverImageUrl());
        }
        if (dto.published() != null) {
            cfg.setPublished(dto.published());
        }
        return bookConfigRepository.save(cfg);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public TourBookConfig uploadBookCover(UUID schoolId, MultipartFile file) {
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        String ext = original.contains(".") ? original.substring(original.lastIndexOf('.') + 1) : "";
        if (!PHOTO_EXTS.contains(ext)) {
            throw new BusinessRuleException("Cover image must be JPG, PNG, or WebP");
        }
        FileStorageService.StoredFile stored = fileStorageService.store(file, "tour");
        String fileNameOnly = stored.relativePath().substring(stored.relativePath().indexOf('/') + 1);
        TourBookConfig cfg = bookConfigRepository.findBySchoolId(schoolId)
                .orElseGet(() -> defaultBookConfig(schoolId));
        cfg.setCoverImageUrl("/api/v1/public/tour/media/" + fileNameOnly);
        return bookConfigRepository.save(cfg);
    }

    private TourBookConfig defaultBookConfig(UUID schoolId) {
        TourBookConfig cfg = new TourBookConfig();
        cfg.setSchoolId(schoolId);
        cfg.setBookTitle("DISCOVER OUR SCHOOL");
        cfg.setBookSubtitle("A Journey Through Learning, Innovation & Excellence");
        cfg.setCoverImageUrl("/images/school-entrance.jpg");
        cfg.setPublished(true);
        return cfg;
    }

    @Transactional(readOnly = true)
    public List<TourLocationDto> listAllAdminLocations(UUID schoolId) {
        return enrichLocations(locationRepository.findBySchoolIdOrderBySortOrderAscCreatedAtAsc(schoolId));
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public TourLocationDto saveLocation(UUID schoolId, UUID id, LocationRequestDto dto) {
        TourLocation loc = id == null ? new TourLocation() : findLocation(schoolId, id);
        loc.setSchoolId(schoolId);
        String slug = (dto.slug() != null && !dto.slug().isBlank())
                ? dto.slug().trim().toLowerCase().replaceAll("[^a-z0-9-]+", "-")
                : dto.name().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-");
        if (id == null) {
            locationRepository.findBySchoolIdAndSlug(schoolId, slug).ifPresent(existing -> {
                throw new BusinessRuleException("A tour location with slug '" + slug + "' already exists");
            });
        }
        loc.setSlug(slug);
        loc.setName(dto.name().trim());
        loc.setSubtitle(dto.subtitle());
        loc.setShortDescription(dto.shortDescription().trim());
        loc.setFacilitiesJson(serializeFacilities(dto.facilities()));
        if (dto.mediaMode() != null && !dto.mediaMode().isBlank()) {
            loc.setMediaMode(dto.mediaMode().trim().toUpperCase());
        }
        if (dto.published() != null) {
            loc.setPublished(dto.published());
        }
        if (dto.sortOrder() != null) {
            loc.setSortOrder(dto.sortOrder());
        } else if (id == null) {
            int nextOrder = locationRepository.findBySchoolIdOrderBySortOrderAscCreatedAtAsc(schoolId).size() + 1;
            loc.setSortOrder(nextOrder);
        }
        TourLocation saved = locationRepository.save(loc);
        return enrichLocations(List.of(saved)).get(0);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public List<TourLocationDto> reorderLocations(UUID schoolId, List<UUID> orderedIds) {
        List<TourLocation> all = locationRepository.findBySchoolIdOrderBySortOrderAscCreatedAtAsc(schoolId);
        Map<UUID, TourLocation> byId = all.stream().collect(Collectors.toMap(TourLocation::getId, x -> x));
        int order = 1;
        for (UUID id : orderedIds) {
            TourLocation loc = byId.get(id);
            if (loc != null) {
                loc.setSortOrder(order++);
                locationRepository.save(loc);
            }
        }
        return listAllAdminLocations(schoolId);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public void deleteLocation(UUID schoolId, UUID id) {
        TourLocation loc = findLocation(schoolId, id);
        locationRepository.delete(loc);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public TourLocationDto uploadMedia(UUID schoolId, UUID locationId, MultipartFile file,
                                       String assetRole, String caption, String aspectType) {
        TourLocation loc = findLocation(schoolId, locationId);
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        String ext = original.contains(".") ? original.substring(original.lastIndexOf('.') + 1) : "";
        String role = assetRole == null ? "PRIMARY" : assetRole.trim().toUpperCase();

        if ("GLB_3D".equals(role)) {
            if (!MODEL_EXTS.contains(ext)) {
                throw new BusinessRuleException("Only .glb or .gltf files are supported for 3D model uploads");
            }
        } else if (!PHOTO_EXTS.contains(ext)) {
            throw new BusinessRuleException("Only JPG, PNG, or WebP architectural photographs are allowed");
        }

        FileStorageService.StoredFile stored = fileStorageService.store(file, "tour");
        String fileNameOnly = stored.relativePath().substring(stored.relativePath().indexOf('/') + 1);
        String publicUrl = "/api/v1/public/tour/media/" + fileNameOnly;

        switch (role) {
            case "PANORAMA_360" -> {
                loc.setPanoramaUrl(publicUrl);
                loc.setMediaMode("PANORAMA_360");
                loc.setDemoAsset(false);
                locationRepository.save(loc);
            }
            case "GLB_3D" -> {
                loc.setModelUrl(publicUrl);
                loc.setMediaMode("GLB_3D");
                loc.setDemoAsset(false);
                locationRepository.save(loc);
            }
            case "GALLERY" -> {
                TourLocationPhoto photo = new TourLocationPhoto();
                photo.setLocationId(loc.getId());
                photo.setImageUrl(publicUrl);
                photo.setCaption(caption != null && !caption.isBlank() ? caption.trim() : loc.getName());
                photo.setAspectType(aspectType == null || aspectType.isBlank() ? "GALLERY" : aspectType.trim().toUpperCase());
                photo.setDemoAsset(false);
                photo.setSortOrder(photoRepository.findByLocationIdOrderBySortOrderAscCreatedAtAsc(loc.getId()).size() + 1);
                photoRepository.save(photo);
            }
            default -> {
                loc.setPrimaryImageUrl(publicUrl);
                loc.setMediaMode("PHOTO");
                loc.setDemoAsset(false);
                locationRepository.save(loc);
            }
        }
        return enrichLocations(List.of(loc)).get(0);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public void deleteGalleryPhoto(UUID schoolId, UUID photoId) {
        TourLocationPhoto photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Tour photo not found"));
        findLocation(schoolId, photo.getLocationId());
        photoRepository.delete(photo);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public TourHotspot addHotspot(UUID schoolId, UUID locationId, HotspotRequestDto dto) {
        TourLocation loc = findLocation(schoolId, locationId);
        if (dto.targetLocationId() != null) {
            findLocation(schoolId, dto.targetLocationId());
        }
        TourHotspot hotspot = new TourHotspot();
        hotspot.setLocationId(loc.getId());
        hotspot.setTargetLocationId(dto.targetLocationId());
        hotspot.setTitle(dto.title().trim());
        hotspot.setDescription(dto.description());
        hotspot.setHotspotType(dto.hotspotType() == null || dto.hotspotType().isBlank()
                ? (dto.targetLocationId() != null ? "NAVIGATE" : "INFO")
                : dto.hotspotType().trim().toUpperCase());
        hotspot.setPosX(Math.max(2.0, Math.min(98.0, dto.posX() == null ? 50.0 : dto.posX())));
        hotspot.setPosY(Math.max(4.0, Math.min(94.0, dto.posY() == null ? 50.0 : dto.posY())));
        hotspot.setSortOrder(hotspotRepository.findByLocationIdOrderBySortOrderAsc(loc.getId()).size() + 1);
        return hotspotRepository.save(hotspot);
    }

    @CacheEvict(value = "publicTourLocations", allEntries = true)
    @Transactional
    public void deleteHotspot(UUID schoolId, UUID hotspotId) {
        TourHotspot hs = hotspotRepository.findById(hotspotId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotspot not found"));
        findLocation(schoolId, hs.getLocationId());
        hotspotRepository.delete(hs);
    }

    public Resource loadMedia(String filename) {
        String safe = filename.replaceAll("[^a-zA-Z0-9._-]", "");
        return fileStorageService.loadAsResource("tour/" + safe);
    }

    private TourLocation findLocation(UUID schoolId, UUID id) {
        return locationRepository.findById(id)
                .filter(l -> l.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Tour location not found"));
    }

    private List<TourLocationDto> enrichLocations(List<TourLocation> locations) {
        if (locations.isEmpty()) return List.of();
        List<UUID> ids = locations.stream().map(TourLocation::getId).toList();
        Map<UUID, List<TourLocationPhoto>> photosByLoc = new LinkedHashMap<>();
        photoRepository.findByLocationIdInOrderBySortOrderAscCreatedAtAsc(ids)
                .forEach(p -> photosByLoc.computeIfAbsent(p.getLocationId(), k -> new ArrayList<>()).add(p));
        Map<UUID, List<TourHotspot>> hotspotsByLoc = new LinkedHashMap<>();
        hotspotRepository.findByLocationIdInOrderBySortOrderAsc(ids)
                .forEach(h -> hotspotsByLoc.computeIfAbsent(h.getLocationId(), k -> new ArrayList<>()).add(h));

        return locations.stream().map(loc -> new TourLocationDto(
                loc.getId(),
                loc.getSlug(),
                loc.getName(),
                loc.getSubtitle(),
                loc.getShortDescription(),
                parseFacilities(loc.getFacilitiesJson()),
                loc.getMediaMode(),
                loc.getPrimaryImageUrl(),
                loc.getPanoramaUrl(),
                loc.getModelUrl(),
                loc.isDemoAsset(),
                loc.isPublished(),
                loc.getSortOrder(),
                photosByLoc.getOrDefault(loc.getId(), List.of()),
                hotspotsByLoc.getOrDefault(loc.getId(), List.of())
        )).toList();
    }

    private List<String> parseFacilities(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String serializeFacilities(List<String> list) {
        if (list == null) return "[]";
        try {
            List<String> cleaned = list.stream().map(String::trim).filter(s -> !s.isEmpty()).toList();
            return objectMapper.writeValueAsString(cleaned);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public record TourLocationDto(
            UUID id,
            String slug,
            String name,
            String subtitle,
            String shortDescription,
            List<String> facilities,
            String mediaMode,
            String primaryImageUrl,
            String panoramaUrl,
            String modelUrl,
            boolean demoAsset,
            boolean published,
            int sortOrder,
            List<TourLocationPhoto> photos,
            List<TourHotspot> hotspots
    ) {}

    public record LocationRequestDto(
            String slug,
            @NotBlank String name,
            String subtitle,
            @NotBlank String shortDescription,
            List<String> facilities,
            String mediaMode,
            Boolean published,
            Integer sortOrder
    ) {}

    public record ReorderDto(List<UUID> orderedIds) {}

    public record HotspotRequestDto(
            UUID targetLocationId,
            @NotBlank String title,
            String description,
            String hotspotType,
            Double posX,
            Double posY
    ) {}

    public record BookConfigDto(
            @NotBlank String bookTitle,
            @NotBlank String bookSubtitle,
            String coverImageUrl,
            Boolean published
    ) {}

    public record PublicBookBundleDto(
            TourBookConfig config,
            List<TourLocationDto> pages
    ) {}
}
