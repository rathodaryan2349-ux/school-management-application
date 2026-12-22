package com.school.erp.student;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "student_guardians")
public class StudentGuardian {
    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "guardian_id", nullable = false)
    private UUID guardianId;
    @Column(nullable = false, length = 40)
    private String relationship;
    @Column(name = "is_primary", nullable = false)
    private boolean primaryGuardian = false;
    @Column(name = "can_pickup", nullable = false)
    private boolean canPickup = true;

    @PrePersist
    protected void prePersist() {
        if (id == null) id = UUID.randomUUID();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public UUID getGuardianId() { return guardianId; }
    public void setGuardianId(UUID guardianId) { this.guardianId = guardianId; }
    public String getRelationship() { return relationship; }
    public void setRelationship(String relationship) { this.relationship = relationship; }
    public boolean isPrimaryGuardian() { return primaryGuardian; }
    public void setPrimaryGuardian(boolean primaryGuardian) { this.primaryGuardian = primaryGuardian; }
    public boolean isCanPickup() { return canPickup; }
    public void setCanPickup(boolean canPickup) { this.canPickup = canPickup; }
}
