package com.school.erp.inventory;

import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class InventoryService {

    private final InventoryItemRepository itemRepository;
    private final InventoryTransactionRepository txRepository;

    public InventoryService(InventoryItemRepository itemRepository, InventoryTransactionRepository txRepository) {
        this.itemRepository = itemRepository;
        this.txRepository = txRepository;
    }

    @Transactional(readOnly = true)
    public List<InventoryItem> listItems(UUID schoolId) {
        return itemRepository.findBySchoolIdOrderByNameAsc(schoolId);
    }

    @Transactional
    public InventoryItem createItem(UUID schoolId, ItemDto dto) {
        InventoryItem item = new InventoryItem();
        item.setSchoolId(schoolId);
        item.setItemCode(dto.itemCode().trim().toUpperCase());
        item.setName(dto.name().trim());
        item.setCategory(dto.category().trim().toUpperCase());
        item.setQuantity(dto.quantity());
        item.setReorderLevel(dto.reorderLevel());
        item.setUnit(dto.unit() == null ? "PCS" : dto.unit().toUpperCase());
        item.setUnitCost(dto.unitCost() != null ? dto.unitCost() : BigDecimal.ZERO);
        item.setSupplierName(dto.supplierName());
        item.setLocation(dto.location());
        item.setConditionStatus(dto.conditionStatus() == null ? "GOOD" : dto.conditionStatus().toUpperCase());
        return itemRepository.save(item);
    }

    @Transactional
    public InventoryTransaction recordTransaction(UserPrincipal principal, TransactionDto dto) {
        InventoryItem item = itemRepository.findById(dto.itemId())
                .filter(i -> i.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found"));

        String type = dto.transactionType().trim().toUpperCase();
        if ("ISSUE".equals(type) || "DAMAGE".equals(type)) {
            if (item.getQuantity() < dto.quantity()) {
                throw new BusinessRuleException("Insufficient stock for item: " + item.getName());
            }
            item.setQuantity(item.getQuantity() - dto.quantity());
            if ("DAMAGE".equals(type)) {
                item.setConditionStatus("PARTIAL_DAMAGED");
            }
        } else if ("PURCHASE".equals(type) || "RETURN".equals(type)) {
            item.setQuantity(item.getQuantity() + dto.quantity());
        } else {
            throw new BusinessRuleException("Invalid transaction type: " + type);
        }
        itemRepository.save(item);

        InventoryTransaction tx = new InventoryTransaction();
        tx.setSchoolId(principal.getSchoolId());
        tx.setItemId(item.getId());
        tx.setTransactionType(type);
        tx.setQuantity(dto.quantity());
        tx.setAssignedTo(dto.assignedTo());
        tx.setRemarks(dto.remarks());
        tx.setRecordedBy(principal.getUserId());
        return txRepository.save(tx);
    }

    @Transactional(readOnly = true)
    public List<InventoryTransaction> listTransactions(UUID schoolId) {
        return txRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    public record ItemDto(@NotBlank String itemCode, @NotBlank String name, @NotBlank String category, @Min(0) int quantity, @Min(0) int reorderLevel, String unit, BigDecimal unitCost, String supplierName, String location, String conditionStatus) {}
    public record TransactionDto(@NotNull UUID itemId, @NotBlank String transactionType, @Min(1) int quantity, String assignedTo, String remarks) {}
}
