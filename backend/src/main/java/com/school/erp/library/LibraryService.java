package com.school.erp.library;

import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class LibraryService {

    private static final BigDecimal FINE_PER_DAY = BigDecimal.valueOf(5);

    private final BookRepository bookRepository;
    private final BookIssueRepository issueRepository;

    public LibraryService(BookRepository bookRepository, BookIssueRepository issueRepository) {
        this.bookRepository = bookRepository;
        this.issueRepository = issueRepository;
    }

    @Transactional(readOnly = true)
    public List<Book> listBooks(UUID schoolId) {
        return bookRepository.findBySchoolIdOrderByTitleAsc(schoolId);
    }

    @Transactional
    public Book addBook(UUID schoolId, BookDto dto) {
        Book b = new Book();
        b.setSchoolId(schoolId);
        b.setIsbn(dto.isbn());
        b.setTitle(dto.title().trim());
        b.setAuthor(dto.author().trim());
        b.setPublisher(dto.publisher());
        b.setCategory(dto.category().trim());
        b.setShelfLocation(dto.shelfLocation());
        b.setTotalCopies(dto.totalCopies());
        b.setAvailableCopies(dto.totalCopies());
        return bookRepository.save(b);
    }

    @Transactional
    public BookIssue issueBook(UserPrincipal principal, IssueBookDto dto) {
        Book book = bookRepository.findById(dto.bookId())
                .filter(b -> b.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Book not found"));
        if (book.getAvailableCopies() <= 0) {
            throw new BusinessRuleException("No available copies remaining for: " + book.getTitle());
        }
        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);

        BookIssue issue = new BookIssue();
        issue.setSchoolId(principal.getSchoolId());
        issue.setBookId(book.getId());
        issue.setBorrowerUserId(dto.borrowerUserId());
        issue.setIssuedBy(principal.getUserId());
        issue.setIssueDate(LocalDate.now());
        issue.setDueDate(dto.dueDate() != null ? dto.dueDate() : LocalDate.now().plusDays(14));
        issue.setStatus("ISSUED");
        return issueRepository.save(issue);
    }

    @Transactional
    public BookIssue returnBook(UUID schoolId, UUID issueId) {
        BookIssue issue = issueRepository.findById(issueId)
                .filter(i -> i.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Book issue record not found"));
        if ("RETURNED".equals(issue.getStatus())) {
            throw new BusinessRuleException("Book has already been returned");
        }
        LocalDate today = LocalDate.now();
        issue.setReturnDate(today);
        if (today.isAfter(issue.getDueDate())) {
            long overdueDays = ChronoUnit.DAYS.between(issue.getDueDate(), today);
            issue.setFineAmount(FINE_PER_DAY.multiply(BigDecimal.valueOf(overdueDays)));
        }
        issue.setStatus("RETURNED");

        bookRepository.findById(issue.getBookId()).ifPresent(book -> {
            book.setAvailableCopies(Math.min(book.getTotalCopies(), book.getAvailableCopies() + 1));
            bookRepository.save(book);
        });
        return issueRepository.save(issue);
    }

    @Transactional(readOnly = true)
    public List<BookIssue> listIssues(UserPrincipal principal, boolean mineOnly) {
        if (mineOnly || principal.hasRole("STUDENT") || principal.hasRole("TEACHER")) {
            return issueRepository.findByBorrowerUserIdOrderByCreatedAtDesc(principal.getUserId());
        }
        return issueRepository.findBySchoolIdOrderByCreatedAtDesc(principal.getSchoolId());
    }

    public record BookDto(String isbn, @NotBlank String title, @NotBlank String author, String publisher, @NotBlank String category, String shelfLocation, @Min(1) int totalCopies) {}
    public record IssueBookDto(@NotNull UUID bookId, @NotNull UUID borrowerUserId, LocalDate dueDate) {}
}
