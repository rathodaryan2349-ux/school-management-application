package com.school.erp.communication;

import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.security.UserPrincipal;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class CommunicationService {

    private static final Set<String> AUTHORIZED_STUDENT_MESSAGE_RECIPIENT_ROLES = Set.of(
            "TEACHER", "PRINCIPAL", "SCHOOL_ADMIN", "SUPER_ADMIN", "LIBRARIAN", "TRANSPORT_MANAGER", "RECEPTIONIST", "ACCOUNTANT"
    );

    private final AnnouncementRepository announcementRepository;
    private final NotificationRepository notificationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final NotificationDispatchService dispatchService;

    public CommunicationService(AnnouncementRepository announcementRepository,
                                NotificationRepository notificationRepository,
                                MessageRepository messageRepository,
                                UserRepository userRepository,
                                NotificationDispatchService dispatchService) {
        this.announcementRepository = announcementRepository;
        this.notificationRepository = notificationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.dispatchService = dispatchService;
    }

    @Transactional(readOnly = true)
    public List<Announcement> listAnnouncements(UUID schoolId) {
        return announcementRepository.findBySchoolIdAndActiveTrueOrderByPublishedAtDesc(schoolId);
    }

    @Transactional
    public Announcement publishAnnouncement(UserPrincipal principal, AnnouncementDto dto) {
        Announcement ann = new Announcement();
        ann.setSchoolId(principal.getSchoolId());
        ann.setTitle(dto.title().trim());
        ann.setContent(dto.content().trim());
        ann.setAudienceRole(dto.audienceRole() == null ? "ALL" : dto.audienceRole().toUpperCase());
        ann.setPriority(dto.priority() == null ? "NORMAL" : dto.priority().toUpperCase());
        ann.setTargetClassId(dto.targetClassId());
        ann.setExpiresAt(dto.expiresAt());
        ann.setCreatedBy(principal.getUserId());
        Announcement saved = announcementRepository.save(ann);

        // Fan out in-app notifications in one batch to matching active users
        List<User> recipients = userRepository.searchUsers(principal.getSchoolId(), null, PageRequest.of(0, 200)).getContent();
        List<Notification> batch = new java.util.ArrayList<>();
        for (User u : recipients) {
            boolean matches = "ALL".equals(ann.getAudienceRole()) ||
                    u.getRoles().stream().anyMatch(r -> r.getCode().equalsIgnoreCase(ann.getAudienceRole()));
            if (matches) {
                Notification n = new Notification();
                n.setSchoolId(principal.getSchoolId());
                n.setUserId(u.getId());
                n.setChannel("IN_APP");
                n.setTitle(saved.getTitle());
                n.setMessage(saved.getContent());
                n.setLinkUrl("/erp/communication");
                batch.add(n);
            }
        }
        if (!batch.isEmpty()) {
            notificationRepository.saveAll(batch);
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Notification> myNotifications(UUID userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public void markNotificationRead(UUID userId, UUID notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .filter(x -> x.getUserId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public int markAllNotificationsRead(UUID userId) {
        List<Notification> unread = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(n -> !n.isRead())
                .peek(n -> n.setRead(true))
                .toList();
        if (!unread.isEmpty()) {
            notificationRepository.saveAll(unread);
        }
        return unread.size();
    }

    @Transactional(readOnly = true)
    public List<Message> myMessages(UUID userId) {
        return messageRepository.findInboxAndSent(userId);
    }

    @Transactional
    public void markMessageRead(UUID userId, UUID messageId) {
        Message m = messageRepository.findById(messageId)
                .filter(x -> x.getRecipientId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Message not found"));
        m.setRead(true);
        messageRepository.save(m);
    }

    @Transactional
    public Message sendMessage(UserPrincipal principal, MessageDto dto) {
        User recipient = userRepository.findById(dto.recipientId())
                .filter(u -> u.getSchoolId().equals(principal.getSchoolId()) && u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Recipient not found"));

        if (principal.hasRole("STUDENT") && !principal.hasRole("SUPER_ADMIN")
                && !principal.hasRole("SCHOOL_ADMIN") && !principal.hasRole("TEACHER")) {
            boolean allowedRecipient = recipient.getRoles().stream()
                    .anyMatch(r -> AUTHORIZED_STUDENT_MESSAGE_RECIPIENT_ROLES.contains(r.getCode()));
            if (!allowedRecipient) {
                throw new UnauthorizedAccessException("Students may only message authorized teachers and school staff");
            }
        }

        Message m = new Message();
        m.setSchoolId(principal.getSchoolId());
        m.setSenderId(principal.getUserId());
        m.setRecipientId(recipient.getId());
        m.setSubject(dto.subject().trim());
        m.setBody(dto.body().trim());
        Message saved = messageRepository.save(m);

        Notification n = new Notification();
        n.setSchoolId(principal.getSchoolId());
        n.setUserId(recipient.getId());
        n.setChannel("IN_APP");
        n.setTitle("New message: " + saved.getSubject());
        n.setMessage("From " + principal.getFullName());
        n.setLinkUrl("/erp/communication");
        notificationRepository.save(n);

        dispatchService.sendEmailIfConfigured(recipient.getEmail(), saved.getSubject(), saved.getBody());
        return saved;
    }

    public record AnnouncementDto(@NotBlank String title, @NotBlank String content, String audienceRole, String priority, UUID targetClassId, Instant expiresAt) {}
    public record MessageDto(@NotNull UUID recipientId, @NotBlank String subject, @NotBlank String body) {}
}
