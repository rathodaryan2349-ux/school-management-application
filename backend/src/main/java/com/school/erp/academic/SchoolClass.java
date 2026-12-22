package com.school.erp.academic;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "classes")
public class SchoolClass extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "branch_id")
    private UUID branchId;
    @Column(nullable = false, length = 32)
    private String code;
    @Column(nullable = false, length = 80)
    private String name;
    @Column(name = "grade_order", nullable = false)
    private int gradeOrder = 1;
    @Column(length = 255)
    private String description;
    @Column(nullable = false)
    private boolean active = true;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getBranchId() { return branchId; }
    public void setBranchId(UUID branchId) { this.branchId = branchId; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getGradeOrder() { return gradeOrder; }
    public void setGradeOrder(int gradeOrder) { this.gradeOrder = gradeOrder; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
