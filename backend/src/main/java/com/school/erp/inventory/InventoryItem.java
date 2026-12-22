package com.school.erp.inventory;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "inventory_items")
public class InventoryItem extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "item_code", nullable = false, length = 40)
    private String itemCode;
    @Column(nullable = false, length = 180)
    private String name;
    @Column(nullable = false, length = 80)
    private String category;
    @Column(nullable = false)
    private int quantity = 0;
    @Column(name = "reorder_level", nullable = false)
    private int reorderLevel = 5;
    @Column(nullable = false, length = 30)
    private String unit = "PCS";
    @Column(name = "unit_cost", precision = 10, scale = 2)
    private BigDecimal unitCost = BigDecimal.ZERO;
    @Column(name = "supplier_name", length = 160)
    private String supplierName;
    @Column(length = 120)
    private String location;
    @Column(name = "condition_status", nullable = false, length = 30)
    private String conditionStatus = "GOOD";

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getItemCode() { return itemCode; }
    public void setItemCode(String itemCode) { this.itemCode = itemCode; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public int getReorderLevel() { return reorderLevel; }
    public void setReorderLevel(int reorderLevel) { this.reorderLevel = reorderLevel; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }
    public String getSupplierName() { return supplierName; }
    public void setSupplierName(String supplierName) { this.supplierName = supplierName; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getConditionStatus() { return conditionStatus; }
    public void setConditionStatus(String conditionStatus) { this.conditionStatus = conditionStatus; }
}
