package com.school.erp.staff;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "staff")
public class Staff extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "branch_id")
    private UUID branchId;
    @Column(name = "user_id", unique = true)
    private UUID userId;
    @Column(name = "department_id")
    private UUID departmentId;
    @Column(name = "employee_code", nullable = false, length = 40)
    private String employeeCode;
    @Column(nullable = false, length = 120)
    private String designation;
    @Column(name = "employment_type", nullable = false, length = 40)
    private String employmentType = "FULL_TIME";
    @Column(name = "joining_date", nullable = false)
    private LocalDate joiningDate;
    @Column(length = 200)
    private String qualification;
    @Column(name = "experience_years", precision = 4, scale = 1)
    private BigDecimal experienceYears = BigDecimal.ZERO;
    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;
    @Column(length = 20)
    private String gender;
    @Column(columnDefinition = "TEXT")
    private String address;
    @Column(name = "emergency_contact", length = 120)
    private String emergencyContact;
    @Column(columnDefinition = "TEXT")
    private String bio;
    @Column(name = "is_teacher", nullable = false)
    private boolean teacher = false;
    @Column(name = "subjects_summary", length = 255)
    private String subjectsSummary;
    @Column(name = "show_on_website", nullable = false)
    private boolean showOnWebsite = false;
    @Column(name = "photo_url", length = 500)
    private String photoUrl;
    @Column(nullable = false, length = 30)
    private String status = "ACTIVE";
    @Column(name = "resignation_date")
    private LocalDate resignationDate;
    @Column(name = "deleted_at")
    private Instant deletedAt;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getDepartmentId() { return departmentId; }
    public void setDepartmentId(UUID departmentId) { this.departmentId = departmentId; }
    public String getEmployeeCode() { return employeeCode; }
    public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }
    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
    public String getEmploymentType() { return employmentType; }
    public void setEmploymentType(String employmentType) { this.employmentType = employmentType; }
    public LocalDate getJoiningDate() { return joiningDate; }
    public void setJoiningDate(LocalDate joiningDate) { this.joiningDate = joiningDate; }
    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }
    public BigDecimal getExperienceYears() { return experienceYears; }
    public void setExperienceYears(BigDecimal experienceYears) { this.experienceYears = experienceYears; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getEmergencyContact() { return emergencyContact; }
    public void setEmergencyContact(String emergencyContact) { this.emergencyContact = emergencyContact; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public boolean isTeacher() { return teacher; }
    public void setTeacher(boolean teacher) { this.teacher = teacher; }
    public String getSubjectsSummary() { return subjectsSummary; }
    public void setSubjectsSummary(String subjectsSummary) { this.subjectsSummary = subjectsSummary; }
    public boolean isShowOnWebsite() { return showOnWebsite; }
    public void setShowOnWebsite(boolean showOnWebsite) { this.showOnWebsite = showOnWebsite; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDate getResignationDate() { return resignationDate; }
    public void setResignationDate(LocalDate resignationDate) { this.resignationDate = resignationDate; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
