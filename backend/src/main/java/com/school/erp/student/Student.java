package com.school.erp.student;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "students")
public class Student extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "branch_id")
    private UUID branchId;
    @Column(name = "user_id", unique = true)
    private UUID userId;
    @Column(name = "admission_number", nullable = false, length = 40)
    private String admissionNumber;
    @Column(name = "roll_number", length = 30)
    private String rollNumber;
    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;
    @Column(name = "last_name", length = 100)
    private String lastName;
    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;
    @Column(nullable = false, length = 20)
    private String gender;
    @Column(name = "blood_group", length = 10)
    private String bloodGroup;
    @Column(length = 60)
    private String nationality = "Indian";
    @Column(length = 40)
    private String category;
    @Column(length = 160)
    private String email;
    @Column(length = 40)
    private String phone;
    @Column(columnDefinition = "TEXT")
    private String address;
    @Column(length = 100)
    private String city;
    @Column(length = 100)
    private String state;
    @Column(name = "postal_code", length = 20)
    private String postalCode;
    @Column(name = "current_class_id")
    private UUID currentClassId;
    @Column(name = "current_section_id")
    private UUID currentSectionId;
    @Column(name = "current_session_id")
    private UUID currentSessionId;
    @Column(name = "admission_date", nullable = false)
    private LocalDate admissionDate;
    @Column(name = "previous_school", length = 200)
    private String previousSchool;
    @Column(name = "medical_notes", columnDefinition = "TEXT")
    private String medicalNotes;
    @Column(name = "photo_url", length = 500)
    private String photoUrl;
    @Column(nullable = false, length = 30)
    private String status = "ACTIVE";
    @Column(name = "deleted_at")
    private Instant deletedAt;

    public String getFullName() {
        return lastName == null || lastName.isBlank() ? firstName : firstName + " " + lastName;
    }

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getAdmissionNumber() { return admissionNumber; }
    public void setAdmissionNumber(String admissionNumber) { this.admissionNumber = admissionNumber; }
    public String getRollNumber() { return rollNumber; }
    public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }
    public String getNationality() { return nationality; }
    public void setNationality(String nationality) { this.nationality = nationality; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getPostalCode() { return postalCode; }
    public void setPostalCode(String postalCode) { this.postalCode = postalCode; }
    public UUID getCurrentClassId() { return currentClassId; }
    public void setCurrentClassId(UUID currentClassId) { this.currentClassId = currentClassId; }
    public UUID getCurrentSectionId() { return currentSectionId; }
    public void setCurrentSectionId(UUID currentSectionId) { this.currentSectionId = currentSectionId; }
    public UUID getCurrentSessionId() { return currentSessionId; }
    public void setCurrentSessionId(UUID currentSessionId) { this.currentSessionId = currentSessionId; }
    public LocalDate getAdmissionDate() { return admissionDate; }
    public void setAdmissionDate(LocalDate admissionDate) { this.admissionDate = admissionDate; }
    public String getPreviousSchool() { return previousSchool; }
    public void setPreviousSchool(String previousSchool) { this.previousSchool = previousSchool; }
    public String getMedicalNotes() { return medicalNotes; }
    public void setMedicalNotes(String medicalNotes) { this.medicalNotes = medicalNotes; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
