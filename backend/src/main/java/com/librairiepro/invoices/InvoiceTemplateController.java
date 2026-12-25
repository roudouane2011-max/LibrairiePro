package com.librairiepro.invoices;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/invoice-templates")
public class InvoiceTemplateController {

    private final InvoiceTemplateService templateService;

    public InvoiceTemplateController(InvoiceTemplateService templateService) {
        this.templateService = templateService;
    }

    @GetMapping
    public List<InvoiceTemplateDto.Response> list(
            @RequestParam(defaultValue = "false") boolean activeOnly
    ) {
        return templateService.listAll(activeOnly);
    }

    @GetMapping("/{id}")
    public InvoiceTemplateDto.Response get(@PathVariable Long id) {
        return templateService.get(id);
    }

    @GetMapping("/resolve")
    public InvoiceTemplateDto.ResolvedTemplate resolve(
            @RequestParam(required = false) Long registerId,
            @RequestParam(defaultValue = "SALE") String docType
    ) {
        return templateService.resolveTemplate(registerId, docType);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public InvoiceTemplateDto.Response create(
            @Valid @RequestBody InvoiceTemplateDto.Request req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return templateService.create(req, getUserId(principal));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public InvoiceTemplateDto.Response update(
            @PathVariable Long id,
            @Valid @RequestBody InvoiceTemplateDto.Request req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return templateService.update(id, req, getUserId(principal));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        templateService.delete(id, getUserId(principal));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/set-default")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> setDefault(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        templateService.setDefault(id, getUserId(principal));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/duplicate")
    @PreAuthorize("hasRole('ADMIN')")
    public InvoiceTemplateDto.Response duplicate(
            @PathVariable Long id,
            @RequestParam(required = false) String newName,
            @RequestParam(required = false) String newCode,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return templateService.duplicate(id, newName, newCode, getUserId(principal));
    }

    private Long getUserId(UserPrincipal principal) {
        return (principal != null && principal.getUser() != null) ? principal.getUser().getId() : null;
    }
}
