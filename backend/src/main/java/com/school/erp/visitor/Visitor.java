package com.school.erp.visitor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "visitors")
public class Visitor {
    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "pass_number", nullable = false, length = 40)
    private String passNumber;
    @Column(name = "visitor_name", nullable = false, length = 160)
    private String visitorName;
    @Column(nullable = false, length = 40)
    private String phone;
    @Column(nullable = false, length = 200)
    private String purpose;
    @Column(name = "person_to_meet", length = 160)
    private String personToMeet;
    @Column(name = "id_proof_type", length = 60)
    private String idProofType;
    @Column(name = "id_proof_number", length = 60)
    private String idProofNumber;
    @Column(name = "entry_time", nullable = false)
    private Instant entryTime;
    @Column(name = "exit_time")
    private Instant exitTime;
    @Column(nullable = false, length = 30)
    private String status = "CHECKED_IN";
    @Column(name = "recorded_by")
    private UUID recordedBy;

    @PrePersist
    protected void prePersist() {
        if (id == null) id = UUID.randomUUID();
        if (entryTime == null) entryTime = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getPassNumber() { return passNumber; }
    public void setPassNumber(String passNumber) { this.passNumber = passNumber; }
    public String getVisitorName() { return visitorName; }
    public void setVisitorName(String visitorName) { this.visitorName = visitorName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public String getPersonToMeet() { return personToMeet; }
    public void setPersonToMeet(String personToMeet) { this.personToMeet = personToMeet; }
    public String getIdProofType() { return idProofType; }
    public void setIdProofType(String idProofType) { this.idProofType = idProofType; }
    public String getIdProofNumber() { return idProofNumber; }
    public void setIdProofNumber(String idProofNumber) { this.idProofNumber = idProofNumber; }
    public Instant getEntryTime() { return entryTime; }
    public void setEntryTime(Instant entryTime) { this.entryTime = entryTime; }
    public Instant getExitTime() { return exitTime; }
    public void setExitTime(Instant exitTime) { this.exitTime = exitTime; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getRecordedBy() { return recordedBy; }
    public void setRecordedBy(UUID recordedBy) { this.recordedBy = recordedBy; }
}
