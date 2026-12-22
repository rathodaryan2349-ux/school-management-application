package com.school.erp.academic;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "sections")
public class Section extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "class_id", nullable = false)
    private UUID classId;
    @Column(nullable = false, length = 32)
    private String name;
    @Column(name = "room_number", length = 32)
    private String roomNumber;
    @Column(nullable = false)
    private int capacity = 40;
    @Column(name = "class_teacher_id")
    private UUID classTeacherId;
    @Column(nullable = false)
    private boolean active = true;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getClassId() { return classId; }
    public void setClassId(UUID classId) { this.classId = classId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public UUID getClassTeacherId() { return classTeacherId; }
    public void setClassTeacherId(UUID classTeacherId) { this.classTeacherId = classTeacherId; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
