package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.domain.entity.Profile;
import com.contractscan.service.auth.ProfileService;
import com.contractscan.web.dto.request.ChangePasswordRequest;
import com.contractscan.web.dto.request.UpdateProfileRequest;
import com.contractscan.web.dto.response.UserDto;
import com.contractscan.web.security.SecurityContextUtil;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        Profile profile = profileService.updateProfile(
                userId, request.fullName(), request.avatarUrl(), request.language());
        UserDto response = new UserDto(
                profile.getId(),
                profile.getEmail(),
                profile.getFullName(),
                profile.getAvatarUrl(),
                profile.getLanguage()
        );
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PutMapping("/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request) {
        String userId = SecurityContextUtil.getCurrentUserId();
        profileService.changePassword(userId, request.oldPassword(), request.newPassword());
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
