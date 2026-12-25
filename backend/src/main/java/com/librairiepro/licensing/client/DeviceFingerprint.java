package com.librairiepro.licensing.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.NetworkInterface;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Enumeration;
import java.util.HexFormat;

/**
 * Generates a stable hardware GUID from CPU, OS, and MAC address.
 * Falls back to hostname if all else fails.
 */
@Component
public class DeviceFingerprint {

    private static final Logger log = LoggerFactory.getLogger(DeviceFingerprint.class);

    private final String cachedGuid;

    public DeviceFingerprint() {
        this.cachedGuid = compute();
        log.info("DeviceFingerprint computed: {}", mask(cachedGuid));
    }

    public String getHardwareGuid() {
        return cachedGuid;
    }

    public String getDeviceName() {
        try {
            return InetAddress.getLocalHost().getHostName();
        } catch (Exception e) {
            return "unknown-host";
        }
    }

    public String getOsVersion() {
        return System.getProperty("os.name") + " " + System.getProperty("os.version");
    }

    private String compute() {
        try {
            StringBuilder sb = new StringBuilder();
            sb.append("OS=").append(System.getProperty("os.name"));
            sb.append("|ARCH=").append(System.getProperty("os.arch"));
            sb.append("|MAC=").append(primaryMac());

            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            byte[] hash = sha.digest(sb.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            log.warn("Failed to compute fingerprint, using hostname", e);
            try {
                return InetAddress.getLocalHost().getHostName();
            } catch (Exception ex) {
                return "unknown-device";
            }
        }
    }

    private String primaryMac() {
        try {
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            while (ifaces.hasMoreElements()) {
                NetworkInterface iface = ifaces.nextElement();
                if (iface.isLoopback() || iface.isVirtual() || !iface.isUp()) continue;
                byte[] mac = iface.getHardwareAddress();
                if (mac != null && mac.length > 0) {
                    return HexFormat.of().formatHex(mac);
                }
            }
        } catch (Exception ignored) {}
        return "no-mac";
    }

    private String mask(String guid) {
        if (guid == null || guid.length() < 12) return guid;
        return guid.substring(0, 8) + "..." + guid.substring(guid.length() - 4);
    }
}
