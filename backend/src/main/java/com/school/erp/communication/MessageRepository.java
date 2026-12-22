package com.school.erp.communication;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface MessageRepository extends JpaRepository<Message, UUID> {
    @Query("SELECT m FROM Message m WHERE m.recipientId = :userId OR m.senderId = :userId ORDER BY m.createdAt DESC")
    List<Message> findInboxAndSent(@Param("userId") UUID userId);
}
