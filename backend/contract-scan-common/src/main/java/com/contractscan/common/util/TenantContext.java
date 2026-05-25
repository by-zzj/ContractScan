package com.contractscan.common.util;

public final class TenantContext {

    private static final ThreadLocal<String> CURRENT_WORKSPACE = new ThreadLocal<>();

    private TenantContext() {}

    public static void set(String workspaceId) {
        CURRENT_WORKSPACE.set(workspaceId);
    }

    public static String get() {
        return CURRENT_WORKSPACE.get();
    }

    public static void clear() {
        CURRENT_WORKSPACE.remove();
    }
}
