package com.erp.localization;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalizationPackageTest {

    @Test
    void fromCode_sa_caseInsensitive() {
        assertThat(LocalizationPackage.fromCode("sa")).isEqualTo(LocalizationPackage.SA);
        assertThat(LocalizationPackage.fromCode("SA")).isEqualTo(LocalizationPackage.SA);
        assertThat(LocalizationPackage.fromCode(" Sa ")).isEqualTo(LocalizationPackage.SA);
    }

    @Test
    void fromCode_generic() {
        assertThat(LocalizationPackage.fromCode("generic")).isEqualTo(LocalizationPackage.GENERIC);
    }

    @Test
    void fromCode_nullOrBlank_defaultsToGeneric() {
        assertThat(LocalizationPackage.fromCode(null)).isEqualTo(LocalizationPackage.GENERIC);
        assertThat(LocalizationPackage.fromCode("")).isEqualTo(LocalizationPackage.GENERIC);
        assertThat(LocalizationPackage.fromCode("   ")).isEqualTo(LocalizationPackage.GENERIC);
    }

    @Test
    void fromCode_unknown_throws() {
        assertThatThrownBy(() -> LocalizationPackage.fromCode("fr"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unknown localization package");
    }

    @Test
    void codeAndLabel() {
        assertThat(LocalizationPackage.SA.code()).isEqualTo("sa");
        assertThat(LocalizationPackage.SA.label()).isEqualTo("Saudi Arabia");
        assertThat(LocalizationPackage.GENERIC.code()).isEqualTo("generic");
    }
}
