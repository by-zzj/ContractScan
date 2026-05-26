package com.contractscan.service.sharing;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.ShareLink;
import com.contractscan.domain.mapper.ShareLinkMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;

@Service
public class ShareService {

    private final ShareLinkMapper shareLinkMapper;
    private final SecureRandom random = new SecureRandom();

    public ShareService(ShareLinkMapper shareLinkMapper) {
        this.shareLinkMapper = shareLinkMapper;
    }

    @Transactional
    public ShareLink createShareLink(String workspaceId, String userId, String contractId,
                                      String password, Integer expireDays) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);

        ShareLink link = new ShareLink();
        link.setWorkspaceId(workspaceId);
        link.setContractId(contractId);
        link.setCreatedBy(userId);
        link.setToken(token);
        link.setPassword(password != null && !password.isBlank() ? password : null);
        link.setExpiresAt(expireDays != null && expireDays > 0
                ? LocalDateTime.now().plusDays(expireDays) : null);
        link.setViewCount(0);
        shareLinkMapper.insert(link);
        return link;
    }

    @Transactional
    public ShareLink verifyAndAccess(String token, String password) {
        ShareLink link = shareLinkMapper.selectOne(
                new LambdaQueryWrapper<ShareLink>()
                        .eq(ShareLink::getToken, token));
        if (link == null) {
            throw BusinessExceptions.notFound("分享链接");
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw BusinessExceptions.forbidden();
        }
        if (link.getPassword() != null && !link.getPassword().equals(password)) {
            throw BusinessExceptions.unauthorized();
        }
        link.setViewCount(link.getViewCount() != null ? link.getViewCount() + 1 : 1);
        shareLinkMapper.updateById(link);
        return link;
    }

    public List<ShareLink> getContractShares(String contractId) {
        return shareLinkMapper.selectList(
                new LambdaQueryWrapper<ShareLink>()
                        .eq(ShareLink::getContractId, contractId)
                        .orderByDesc(ShareLink::getCreatedAt));
    }

    @Transactional
    public void revokeShare(String linkId) {
        ShareLink link = shareLinkMapper.selectById(linkId);
        if (link == null) {
            throw BusinessExceptions.notFound("分享链接");
        }
        shareLinkMapper.deleteById(linkId);
    }
}
