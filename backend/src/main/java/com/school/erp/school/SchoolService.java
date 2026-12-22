package com.school.erp.school;

import com.school.erp.common.AppConstants;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class SchoolService {

    private final SchoolRepository schoolRepository;
    private final BranchRepository branchRepository;
    private final AcademicSessionRepository sessionRepository;
    private final SchoolSettingRepository settingRepository;

    public SchoolService(SchoolRepository schoolRepository,
                         BranchRepository branchRepository,
                         AcademicSessionRepository sessionRepository,
                         SchoolSettingRepository settingRepository) {
        this.schoolRepository = schoolRepository;
        this.branchRepository = branchRepository;
        this.sessionRepository = sessionRepository;
        this.settingRepository = settingRepository;
    }

    @Transactional(readOnly = true)
    public School getSchoolProfile(UUID schoolId) {
        UUID id = schoolId != null ? schoolId : AppConstants.DEFAULT_SCHOOL_ID;
        return schoolRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("School profile not found"));
    }

    @Transactional
    public School updateSchoolProfile(UUID schoolId, SchoolUpdateDto dto) {
        School school = getSchoolProfile(schoolId);
        school.setName(dto.name());
        school.setTagline(dto.tagline());
        school.setAffiliationBoard(dto.affiliationBoard());
        school.setAffiliationNumber(dto.affiliationNumber());
        school.setEmail(dto.email());
        school.setPhone(dto.phone());
        school.setWebsite(dto.website());
        school.setAddress(dto.address());
        school.setCity(dto.city());
        school.setState(dto.state());
        school.setCountry(dto.country());
        school.setPostalCode(dto.postalCode());
        if (dto.logoUrl() != null) {
            school.setLogoUrl(dto.logoUrl());
        }
        return schoolRepository.save(school);
    }

    @Transactional(readOnly = true)
    public List<Branch> listBranches(UUID schoolId) {
        return branchRepository.findBySchoolIdAndDeletedAtIsNullOrderByMainBranchDescNameAsc(schoolId);
    }

    @Transactional
    public Branch createBranch(UUID schoolId, BranchRequestDto dto) {
        Branch branch = new Branch();
        branch.setSchoolId(schoolId);
        branch.setCode(dto.code().trim().toUpperCase());
        branch.setName(dto.name().trim());
        branch.setAddress(dto.address());
        branch.setPhone(dto.phone());
        branch.setEmail(dto.email());
        branch.setMainBranch(dto.mainBranch());
        return branchRepository.save(branch);
    }

    @Transactional(readOnly = true)
    public List<AcademicSession> listSessions(UUID schoolId) {
        return sessionRepository.findBySchoolIdOrderByStartDateDesc(schoolId);
    }

    @Transactional(readOnly = true)
    public AcademicSession getCurrentSession(UUID schoolId) {
        return sessionRepository.findBySchoolIdAndCurrentTrue(schoolId)
                .orElseThrow(() -> new ResourceNotFoundException("Active academic session not configured"));
    }

    @Transactional
    public AcademicSession createSession(UUID schoolId, SessionRequestDto dto) {
        if (dto.endDate().isBefore(dto.startDate())) {
            throw new BusinessRuleException("Session end date must be after start date");
        }
        if (dto.current()) {
            sessionRepository.findBySchoolIdAndCurrentTrue(schoolId).ifPresent(existing -> {
                existing.setCurrent(false);
                sessionRepository.save(existing);
            });
        }
        AcademicSession session = new AcademicSession();
        session.setSchoolId(schoolId);
        session.setName(dto.name().trim());
        session.setStartDate(dto.startDate());
        session.setEndDate(dto.endDate());
        session.setCurrent(dto.current());
        return sessionRepository.save(session);
    }

    @Transactional
    public AcademicSession activateSession(UUID schoolId, UUID sessionId) {
        AcademicSession target = sessionRepository.findById(sessionId)
                .filter(s -> s.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Academic session not found"));
        sessionRepository.findBySchoolIdAndCurrentTrue(schoolId).ifPresent(existing -> {
            existing.setCurrent(false);
            sessionRepository.save(existing);
        });
        target.setCurrent(true);
        return sessionRepository.save(target);
    }

    @Transactional(readOnly = true)
    public List<SchoolSetting> listSettings(UUID schoolId) {
        return settingRepository.findBySchoolIdOrderByCategoryAscSettingKeyAsc(schoolId);
    }

    @Transactional
    public SchoolSetting upsertSetting(UUID schoolId, SettingRequestDto dto) {
        SchoolSetting setting = settingRepository.findBySchoolIdAndSettingKey(schoolId, dto.settingKey().trim())
                .orElseGet(() -> {
                    SchoolSetting created = new SchoolSetting();
                    created.setSchoolId(schoolId);
                    created.setSettingKey(dto.settingKey().trim());
                    return created;
                });
        setting.setSettingValue(dto.settingValue());
        setting.setCategory(dto.category() == null ? "GENERAL" : dto.category().trim().toUpperCase());
        return settingRepository.save(setting);
    }

    public record SchoolUpdateDto(
            @NotBlank String name,
            String tagline,
            String affiliationBoard,
            String affiliationNumber,
            String email,
            String phone,
            String website,
            String address,
            String city,
            String state,
            String country,
            String postalCode,
            String logoUrl
    ) {}

    public record BranchRequestDto(
            @NotBlank String code,
            @NotBlank String name,
            String address,
            String phone,
            String email,
            boolean mainBranch
    ) {}

    public record SessionRequestDto(
            @NotBlank String name,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            boolean current
    ) {}

    public record SettingRequestDto(
            @NotBlank String settingKey,
            String settingValue,
            String category
    ) {}
}
