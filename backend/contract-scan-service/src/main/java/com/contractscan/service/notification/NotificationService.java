package com.contractscan.service.notification;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.contractscan.common.dto.NotificationCountResponse;
import com.contractscan.common.dto.NotificationResponse;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Notification;
import com.contractscan.domain.mapper.NotificationMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationMapper notificationMapper;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationMapper notificationMapper,
                                SimpMessagingTemplate messagingTemplate) {
        this.notificationMapper = notificationMapper;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public NotificationResponse sendToUser(String userId, String workspaceId, String type,
                                           String title, String message, String relatedContractId) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setWorkspaceId(workspaceId);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setRelatedContractId(relatedContractId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());
        notificationMapper.insert(notification);

        NotificationResponse response = toResponse(notification);

        try {
            messagingTemplate.convertAndSendToUser(
                    userId,
                    "/queue/notifications",
                    response
            );
        } catch (Exception e) {
            log.error("Failed to send WebSocket notification to user {}: {}", userId, e.getMessage(), e);
        }

        return response;
    }

    public NotificationCountResponse getUnreadCount(String userId) {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getUserId, userId)
                .eq(Notification::getIsRead, false);
        long unreadCount = notificationMapper.selectCount(wrapper);

        wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getUserId, userId);
        long totalCount = notificationMapper.selectCount(wrapper);

        return new NotificationCountResponse(unreadCount, totalCount);
    }

    public List<NotificationResponse> getNotifications(String userId, int page, int pageSize) {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getUserId, userId)
                .orderByDesc(Notification::getCreatedAt);

        IPage<Notification> result = notificationMapper.selectPage(
                new Page<>(page, pageSize), wrapper);

        return result.getRecords().stream()
                .map(this::toResponse)
                .toList();
    }

    public long getTotalCount(String userId) {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getUserId, userId);
        return notificationMapper.selectCount(wrapper);
    }

    @Transactional
    public void markAsRead(String userId, String notificationId) {
        Notification notification = notificationMapper.selectById(notificationId);
        if (notification == null || !notification.getUserId().equals(userId)) {
            throw BusinessExceptions.notFound("通知");
        }
        notification.setIsRead(true);
        notificationMapper.updateById(notification);
    }

    @Transactional
    public void markAllAsRead(String userId) {
        LambdaQueryWrapper<Notification> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Notification::getUserId, userId)
                .eq(Notification::getIsRead, false);
        List<Notification> unread = notificationMapper.selectList(wrapper);
        for (Notification n : unread) {
            n.setIsRead(true);
            notificationMapper.updateById(n);
        }
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getUserId(),
                n.getWorkspaceId(),
                n.getType(),
                n.getTitle(),
                n.getMessage(),
                n.getRelatedContractId(),
                Boolean.TRUE.equals(n.getIsRead()),
                n.getCreatedAt()
        );
    }
}
