package com.librairiepro.menu;

import com.librairiepro.auth.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/menu")
public class MenuPreferenceController {

    private final MenuPreferenceService service;

    public MenuPreferenceController(MenuPreferenceService service) {
        this.service = service;
    }

    /** Current user's menu (used by layout.js) */
    @GetMapping("/my")
    public List<MenuPreferenceDto.Item> myMenu(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) return MenuPreferenceService.DEFAULT_MENU;
        boolean isAdmin = principal.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return service.getMenuForUser(principal.getUser().getId(), isAdmin);
    }

    /** Update own menu */
    @PutMapping("/my")
    public List<MenuPreferenceDto.Item> updateMyMenu(
            @RequestBody MenuPreferenceDto.UpdateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) throw new IllegalStateException("Not authenticated");
        return service.saveMenuForUser(principal.getUser().getId(), req.items());
    }

    /** Reset own menu */
    @DeleteMapping("/my")
    public ResponseEntity<Void> resetMyMenu(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) throw new IllegalStateException("Not authenticated");
        service.resetMenuForUser(principal.getUser().getId());
        return ResponseEntity.noContent().build();
    }

    /** Admin: get another user's menu */
    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public List<MenuPreferenceDto.Item> getUserMenu(@PathVariable Long userId) {
        return service.getMenuForUser(userId, true);
    }

    /** Admin: update another user's menu */
    @PutMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public List<MenuPreferenceDto.Item> updateUserMenu(
            @PathVariable Long userId,
            @RequestBody MenuPreferenceDto.UpdateRequest req) {
        return service.saveMenuForUser(userId, req.items());
    }

    /** Admin: reset another user's menu */
    @DeleteMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> resetUserMenu(@PathVariable Long userId) {
        service.resetMenuForUser(userId);
        return ResponseEntity.noContent().build();
    }
}

