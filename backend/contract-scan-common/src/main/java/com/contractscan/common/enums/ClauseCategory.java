package com.contractscan.common.enums;

public enum ClauseCategory {
    INDEMNIFICATION,
    LIMITATION_OF_LIABILITY,
    TERMINATION,
    CONFIDENTIALITY,
    PAYMENT_TERMS,
    INTELLECTUAL_PROPERTY,
    NON_COMPETE,
    GOVERNING_LAW,
    FORCE_MAJEURE,
    DATA_PRIVACY,
    WARRANTY,
    DISPUTE_RESOLUTION,
    OTHER;

    public static ClauseCategory fromString(String s) {
        if (s == null) return OTHER;
        try {
            return valueOf(s.toUpperCase());
        } catch (IllegalArgumentException e) {
            return OTHER;
        }
    }
}
