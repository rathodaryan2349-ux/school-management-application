package com.school.erp.common;

import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "png", "jpg", "jpeg", "webp", "doc", "docx", "xls", "xlsx", "csv", "glb", "gltf"
    );

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/webp",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/csv",
            "text/plain",
            "model/gltf-binary",
            "model/gltf+json",
            "application/octet-stream"
    );

    private final Path rootLocation;
    private final long maxFileSizeBytes;

    public FileStorageService(
            @Value("${app.storage.upload-dir:./uploads}") String uploadDir,
            @Value("${app.storage.max-file-size-bytes:10485760}") long maxFileSizeBytes) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(rootLocation);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize upload directory", e);
        }
    }

    public StoredFile store(MultipartFile file, String subDirectory) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Uploaded file must not be empty");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new BusinessRuleException("File exceeds maximum allowed size of " + (maxFileSizeBytes / (1024 * 1024)) + "MB");
        }

        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename());
        String extension = StringUtils.getFilenameExtension(originalName);
        if (extension == null || !ALLOWED_EXTENSIONS.contains(extension.toLowerCase())) {
            throw new BusinessRuleException("Unsupported file extension: " + extension);
        }

        String contentType = file.getContentType();
        String lowerExt = extension.toLowerCase();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessRuleException("Unsupported file MIME type: " + contentType);
        }
        if ("application/octet-stream".equalsIgnoreCase(contentType) && !"glb".equals(lowerExt) && !"gltf".equals(lowerExt)) {
            throw new BusinessRuleException("Binary stream uploads are only permitted for GLB/GLTF 3D models");
        }

        String safeSubDir = subDirectory.replaceAll("[^a-zA-Z0-9_-]", "");
        Path targetDir = rootLocation.resolve(safeSubDir).normalize();
        if (!targetDir.startsWith(rootLocation)) {
            throw new BusinessRuleException("Invalid storage sub-directory");
        }

        try {
            Files.createDirectories(targetDir);
            String storedFilename = UUID.randomUUID() + "." + extension.toLowerCase();
            Path targetFile = targetDir.resolve(storedFilename).normalize();
            if (!targetFile.startsWith(targetDir)) {
                throw new BusinessRuleException("Invalid file destination path");
            }
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, targetFile, StandardCopyOption.REPLACE_EXISTING);
            }
            String relativePath = safeSubDir + "/" + storedFilename;
            return new StoredFile(relativePath, originalName, contentType, file.getSize());
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded file", e);
        }
    }

    public Resource loadAsResource(String relativePath) {
        try {
            Path resolved = rootLocation.resolve(relativePath).normalize();
            if (!resolved.startsWith(rootLocation) || !Files.exists(resolved)) {
                throw new ResourceNotFoundException("File not found");
            }
            Resource resource = new UrlResource(resolved.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not readable");
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Invalid file path: " + e.getMessage());
        }
    }

    public record StoredFile(String relativePath, String originalName, String contentType, long size) {}
}
