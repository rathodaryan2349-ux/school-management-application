package com.school.erp.library;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/library")
public class LibraryController {

    private final LibraryService libraryService;

    public LibraryController(LibraryService libraryService) {
        this.libraryService = libraryService;
    }

    @GetMapping("/books")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Book>> listBooks(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(libraryService.listBooks(principal.getSchoolId()));
    }

    @PostMapping("/books")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','LIBRARIAN')")
    public ApiResponse<Book> addBook(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LibraryService.BookDto dto) {
        return ApiResponse.ok("Book added to catalog", libraryService.addBook(principal.getSchoolId(), dto));
    }

    @GetMapping("/issues")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<BookIssue>> listIssues(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "false") boolean mine) {
        boolean canViewAll = !mine && (principal.hasRole("SUPER_ADMIN") || principal.hasRole("SCHOOL_ADMIN") || principal.hasRole("LIBRARIAN"));
        return ApiResponse.ok(libraryService.listIssues(principal, !canViewAll));
    }

    @PostMapping("/issues")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','LIBRARIAN')")
    public ApiResponse<BookIssue> issueBook(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LibraryService.IssueBookDto dto) {
        return ApiResponse.ok("Book issued", libraryService.issueBook(principal, dto));
    }

    @PatchMapping("/issues/{id}/return")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','LIBRARIAN')")
    public ApiResponse<BookIssue> returnBook(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok("Book returned", libraryService.returnBook(principal.getSchoolId(), id));
    }
}
