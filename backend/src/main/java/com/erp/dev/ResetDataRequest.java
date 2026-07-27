package com.erp.dev;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ResetDataRequest(
        @JsonProperty("mode") ResetMode mode,
        @JsonProperty("confirm") String confirm
) {}
