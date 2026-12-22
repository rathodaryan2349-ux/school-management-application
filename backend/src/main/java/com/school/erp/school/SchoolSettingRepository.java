package com.school.erp.school;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SchoolSettingRepository extends JpaRepository<SchoolSetting, UUID> {
    List<SchoolSetting> findBySchoolIdOrderByCategoryAscSettingKeyAsc(UUID schoolId);
    Optional<SchoolSetting> findBySchoolIdAndSettingKey(UUID schoolId, String settingKey);
}
