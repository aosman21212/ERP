package com.erp.dev;

import java.util.List;

public record ResetStatusDto(boolean enabled, List<String> modes) {}
