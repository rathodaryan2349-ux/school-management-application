package com.school.erp.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findBySchoolIdAndUsernameIgnoreCaseAndDeletedAtIsNull(UUID schoolId, String username);
    Optional<User> findBySchoolIdAndEmailIgnoreCaseAndDeletedAtIsNull(UUID schoolId, String email);

    @Query("""
            SELECT u FROM User u
            WHERE u.schoolId = :schoolId AND u.deletedAt IS NULL
              AND (LOWER(u.username) = LOWER(:login) OR LOWER(u.email) = LOWER(:login))
            """)
    Optional<User> findActiveByLogin(@Param("schoolId") UUID schoolId, @Param("login") String login);

    @Query("""
            SELECT u FROM User u
            WHERE u.schoolId = :schoolId AND u.deletedAt IS NULL
              AND (:search IS NULL OR :search = '' OR
                   LOWER(u.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(COALESCE(u.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.username) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY u.createdAt DESC
            """)
    Page<User> searchUsers(@Param("schoolId") UUID schoolId, @Param("search") String search, Pageable pageable);
}
