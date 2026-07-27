package com.erp.cache;

import org.springframework.boot.cache.autoconfigure.RedisCacheManagerBuilderCustomizer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.serializer.GenericJacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;
import tools.jackson.databind.jsontype.BasicPolymorphicTypeValidator;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Configuration
@EnableCaching
public class RedisCacheConfig {

    public static final String ACCOUNTS = "accounts";
    public static final String JOURNALS = "journals";
    public static final String TAXES = "taxes";
    public static final String UOMS = "uoms";
    public static final String PRODUCTS = "products";
    public static final String PARTNERS = "partners";
    public static final String PAYMENT_TERMS = "payment-terms";
    public static final String FISCAL_POSITIONS = "fiscal-positions";
    public static final String ANALYTIC_ACCOUNTS = "analytic-accounts";

    @Bean
    public RedisCacheConfiguration redisCacheConfiguration() {
        var typeValidator = BasicPolymorphicTypeValidator.builder()
                .allowIfSubType("com.erp.")
                .allowIfSubType("java.util.")
                .allowIfSubType("java.math.")
                .allowIfSubType("java.time.")
                .allowIfSubType("java.lang.")
                .build();

        var valueSerializer = GenericJacksonJsonRedisSerializer.builder()
                .enableDefaultTyping(typeValidator)
                .build();

        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .disableCachingNullValues()
                .prefixCacheNameWith("erp:")
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(valueSerializer));
    }

    @Bean
    public RedisCacheManagerBuilderCustomizer redisCacheManagerBuilderCustomizer(
            RedisCacheConfiguration redisCacheConfiguration) {
        Map<String, RedisCacheConfiguration> caches = new HashMap<>();
        caches.put(ACCOUNTS, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(JOURNALS, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(TAXES, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(UOMS, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(PRODUCTS, redisCacheConfiguration.entryTtl(Duration.ofMinutes(30)));
        caches.put(PARTNERS, redisCacheConfiguration.entryTtl(Duration.ofMinutes(15)));
        caches.put(PAYMENT_TERMS, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(FISCAL_POSITIONS, redisCacheConfiguration.entryTtl(Duration.ofHours(1)));
        caches.put(ANALYTIC_ACCOUNTS, redisCacheConfiguration.entryTtl(Duration.ofMinutes(30)));

        return builder -> builder
                .cacheDefaults(redisCacheConfiguration)
                .withInitialCacheConfigurations(caches);
    }
}
