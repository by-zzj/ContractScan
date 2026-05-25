package com.contractscan.common.constant;

public final class AppConstants {

    private AppConstants() {}

    public static final String APP_NAME = "ContractScan AI";

    // File
    public static final long MAX_FILE_SIZE = 20_971_520L; // 20MB
    public static final int MAX_FILE_SIZE_MB = 20;

    // Tier limits
    public static final int FREE_TIER_MONTHLY_LIMIT = 3;

    // AI
    public static final int AI_TIMEOUT_MS = 30_000;
    public static final int AI_CONCURRENCY_LIMIT = 3;
    public static final int MAX_CLAUSE_CHARS = 3_000;
    public static final int MIN_CLAUSE_CHARS = 50;

    // Cache
    public static final int AI_CACHE_TTL_DAYS = 7;

    // Signed URL
    public static final int SIGNED_URL_EXPIRY_SECONDS = 300;

    // Circuit Breaker
    public static final int CIRCUIT_BREAKER_THRESHOLD = 5;
    public static final long CIRCUIT_BREAKER_RESET_MS = 60_000;

    // Pagination
    public static final int PAGE_SIZE_DEFAULT = 20;
    public static final int PAGE_SIZE_MAX = 100;

    // Auth
    public static final int PASSWORD_HASH_ROUNDS = 12;
    public static final long ACCESS_TOKEN_EXPIRATION_MS = 15 * 60 * 1000; // 15 min
    public static final long REFRESH_TOKEN_EXPIRATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

    // File types
    public static final String FILE_TYPE_PDF = "pdf";
    public static final String FILE_TYPE_DOCX = "docx";
}
