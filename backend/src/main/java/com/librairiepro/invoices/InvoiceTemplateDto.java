package com.librairiepro.invoices;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public class InvoiceTemplateDto {

    public record Response(
            Long id,
            String code,
            String name,
            String paperSize,
            Long commercialRegisterId,
            String commercialRegisterName,
            String docType,
            Boolean active,
            Boolean defaultTemplate,
            Boolean systemTemplate,
            Integer version,
            String configJson,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @NotBlank(message = "رمز القالب مطلوب")
            String code,

            @NotBlank(message = "اسم القالب مطلوب")
            String name,

            String paperSize,
            Long commercialRegisterId,
            String docType,
            Boolean active,
            Boolean defaultTemplate,
            @NotBlank(message = "تكوين القالب مطلوب")
            String configJson
    ) {}

    public record ResolvedTemplate(
            Long id,
            String code,
            String name,
            String paperSize,
            String docType,
            Integer version,
            String configJson,
            String resolutionSource // "REGISTER", "DOC_TYPE", "GLOBAL_DEFAULT", "SYSTEM_FALLBACK"
    ) {}
}
