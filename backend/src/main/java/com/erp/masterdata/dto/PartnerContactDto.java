package com.erp.masterdata.dto;



public record PartnerContactDto(

        Long id,

        String name,

        String type,

        String email,

        String phone,

        String street,

        String city

) {}

