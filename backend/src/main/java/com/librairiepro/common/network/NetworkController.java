package com.librairiepro.common.network;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/network")
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'DEVICE_VIEW', 'SETTINGS_MANAGE', 'MANAGE_SETTINGS')")
public class NetworkController {

    private final LanNetworkService service;

    public NetworkController(LanNetworkService service) {
        this.service = service;
    }

    @GetMapping("/info")
    public Map<String, Object> info() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("port", service.getServerPort());
        m.put("primaryUrl", service.getPrimaryLanUrl());
        m.put("addresses", service.getLanAddresses());
        return m;
    }
}
