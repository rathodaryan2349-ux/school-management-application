package com.school.erp.inventory;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/items")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','HR_MANAGER','STAFF')")
    public ApiResponse<List<InventoryItem>> listItems(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(inventoryService.listItems(principal.getSchoolId()));
    }

    @PostMapping("/items")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<InventoryItem> createItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody InventoryService.ItemDto dto) {
        return ApiResponse.ok("Inventory item created", inventoryService.createItem(principal.getSchoolId(), dto));
    }

    @GetMapping("/transactions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT')")
    public ApiResponse<List<InventoryTransaction>> listTransactions(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(inventoryService.listTransactions(principal.getSchoolId()));
    }

    @PostMapping("/transactions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<InventoryTransaction> recordTransaction(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody InventoryService.TransactionDto dto) {
        return ApiResponse.ok("Transaction recorded", inventoryService.recordTransaction(principal, dto));
    }
}
