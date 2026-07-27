package com.erp.localization;

public enum LocalizationPackage {
    GENERIC("generic", "Generic"),
    SA("sa", "Saudi Arabia");

    private final String code;
    private final String label;

    LocalizationPackage(String code, String label) {
        this.code = code;
        this.label = label;
    }

    public String code() {
        return code;
    }

    public String label() {
        return label;
    }

    public static LocalizationPackage fromCode(String code) {
        if (code == null || code.isBlank()) {
            return GENERIC;
        }
        for (LocalizationPackage p : values()) {
            if (p.code.equalsIgnoreCase(code.trim())) {
                return p;
            }
        }
        throw new IllegalArgumentException("Unknown localization package: " + code);
    }
}
