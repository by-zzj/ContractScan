package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.service.auth.AuthService;
import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.auth.dto.LoginResult;
import com.contractscan.service.auth.dto.TokenPair;
import com.contractscan.web.dto.request.LoginRequest;
import com.contractscan.web.dto.request.RefreshTokenRequest;
import com.contractscan.web.dto.request.RegisterRequest;
import com.contractscan.web.dto.response.LoginResponse;
import com.contractscan.web.dto.response.UserDto;
import com.contractscan.web.security.SecurityContextUtil;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthController(AuthService authService, JwtTokenProvider jwtTokenProvider) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<LoginResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        authService.register(request.email(), request.password(),
                request.fullName(), request.language());
        LoginResult result = authService.login(request.email(), request.password());
        LoginResponse response = toLoginResponse(result);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        LoginResult result = authService.login(request.email(), request.password());
        LoginResponse response = toLoginResponse(result);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<LoginResponse>> refresh(
            @Valid @RequestBody RefreshTokenRequest request) {
        TokenPair pair = authService.refreshAccessToken(request.refreshToken());
        String userId = jwtTokenProvider.getUserIdFromToken(pair.accessToken());
        com.contractscan.service.auth.dto.UserDto serviceUser = authService.getCurrentUser(userId);
        LoginResponse response = new LoginResponse(
                pair.accessToken(),
                pair.refreshToken(),
                new LoginResponse.UserInfo(serviceUser.id(), serviceUser.email(), serviceUser.fullName())
        );
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        String userId = SecurityContextUtil.getCurrentUserId();
        authService.logout(userId, null);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> getCurrentUser() {
        String userId = SecurityContextUtil.getCurrentUserId();
        com.contractscan.service.auth.dto.UserDto serviceUser = authService.getCurrentUser(userId);
        UserDto response = new UserDto(
                serviceUser.id(),
                serviceUser.email(),
                serviceUser.fullName(),
                serviceUser.avatarUrl(),
                serviceUser.language()
        );
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    private LoginResponse toLoginResponse(LoginResult result) {
        return new LoginResponse(
                result.accessToken(),
                result.refreshToken(),
                new LoginResponse.UserInfo(
                        result.user().id(),
                        result.user().email(),
                        result.user().fullName()
                )
        );
    }
}
