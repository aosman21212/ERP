package com.erp.masterdata.dto;



public record PartnerBankAccountDto(

        Long id,

        String accountNumber,

        String bankName,

        Boolean sendMoney

) {}

