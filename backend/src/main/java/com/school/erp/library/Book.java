package com.school.erp.library;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "books")
public class Book extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(length = 32)
    private String isbn;
    @Column(nullable = false, length = 220)
    private String title;
    @Column(nullable = false, length = 160)
    private String author;
    @Column(length = 160)
    private String publisher;
    @Column(nullable = false, length = 80)
    private String category;
    @Column(name = "shelf_location", length = 60)
    private String shelfLocation;
    @Column(name = "total_copies", nullable = false)
    private int totalCopies = 1;
    @Column(name = "available_copies", nullable = false)
    private int availableCopies = 1;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getIsbn() { return isbn; }
    public void setIsbn(String isbn) { this.isbn = isbn; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getShelfLocation() { return shelfLocation; }
    public void setShelfLocation(String shelfLocation) { this.shelfLocation = shelfLocation; }
    public int getTotalCopies() { return totalCopies; }
    public void setTotalCopies(int totalCopies) { this.totalCopies = totalCopies; }
    public int getAvailableCopies() { return availableCopies; }
    public void setAvailableCopies(int availableCopies) { this.availableCopies = availableCopies; }
}
