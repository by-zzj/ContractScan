package com.contractscan.web.security;

import com.contractscan.common.util.TenantContext;
import com.contractscan.service.workspace.WorkspaceAuthService;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.stereotype.Component;

import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.lang.reflect.Parameter;

@Aspect
@Component
public class WorkspaceAuthAspect {

    private final WorkspaceAuthService workspaceAuthService;

    public WorkspaceAuthAspect(WorkspaceAuthService workspaceAuthService) {
        this.workspaceAuthService = workspaceAuthService;
    }

    @Before("@annotation(requireRole)")
    public void checkWorkspaceAccess(JoinPoint joinPoint, RequireWorkspaceRole requireRole) {
        String userId = SecurityContextUtil.getCurrentUserId();
        String workspaceId = extractWorkspaceId(joinPoint);

        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, requireRole.value());
        TenantContext.set(workspaceId);
    }

    private String extractWorkspaceId(JoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        Parameter[] parameters = method.getParameters();
        Object[] args = joinPoint.getArgs();

        for (int i = 0; i < parameters.length; i++) {
            WorkspaceId annotation = parameters[i].getAnnotation(WorkspaceId.class);
            if (annotation != null && args[i] instanceof String s) {
                return s;
            }
        }

        for (int i = 0; i < parameters.length; i++) {
            if ("workspaceId".equals(parameters[i].getName()) && args[i] instanceof String s) {
                return s;
            }
        }

        throw new IllegalArgumentException(
                "No @WorkspaceId parameter found. Annotate the workspaceId parameter with @WorkspaceId.");
    }
}
