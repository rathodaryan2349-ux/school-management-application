package com.school.erp.student;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "guardians")
public class Guardian extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "user_id", unique = true)
    private UUID userId;
    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;
    @Column(name = "relation_type", nullable = false, length = 40)
    private String relationType = "PARENT";
    @Column(length = 160)
    private String email;
    @Column(nullable = false, length = 40)
    private String phone;
    @Column(name = "alternate_phone", length = 40)
    private String alternatePhone;
    @Column(length = 120)
    private String occupation;
    @Column(name = "annual_income", length = 60)
    private String annualIncome;
    @Column(columnDefinition = "TEXT")
    private String address;
    @Column(name = "is_emergency_contact", nullable = false)
    private boolean emergencyContact = true;
    @Column(name = "deleted_at")
    private Instant deletedAt;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getRelationType() { return relationType; }
    public void setRelationType(String relationType) { this.relationType = relationType; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAlternatePhone() { return alternatePhone; }
    public void setAlternatePhone(String alternatePhone) { this.alternatePhone = alternatePhone; }
    public String getOccupation() { return occupation; }
    public void setOccupation(String occupation) { this.occupation = occupation; }
    public String getAnnualIncome() { return annualIncome; }
    public void setAnnualIncome(String annualIncome) { this.annualIncome = annualIncome; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public boolean isEmergencyContact() { return emergencyContact; }
    public void setEmergencyContact(boolean emergencyContact) { this.emergencyContact = emergencyContact; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
