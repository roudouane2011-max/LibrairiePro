package com.librairiepro.common.network;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Discovers LAN IP addresses and provides the server URL for client devices.
 */
@Service
public class LanNetworkService {

    @Value("${server.port:9090}")
    private int serverPort;

    /** Returns all LAN IPv4 addresses this server listens on. */
    public List<Map<String, String>> getLanAddresses() {
        List<Map<String, String>> result = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            while (ifaces.hasMoreElements()) {
                NetworkInterface iface = ifaces.nextElement();
                if (!iface.isUp() || iface.isLoopback() || iface.isVirtual()) continue;

                Enumeration<InetAddress> addrs = iface.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress()) {
                        Map<String, String> entry = new LinkedHashMap<>();
                        entry.put("interface", iface.getDisplayName());
                        entry.put("ip", addr.getHostAddress());
                        entry.put("url", "http://" + addr.getHostAddress() + ":" + serverPort);
                        result.add(entry);
                    }
                }
            }
        } catch (Exception ignored) {}
        return result;
    }

    /** Returns the best guess LAN URL (first non-loopback IPv4). */
    public String getPrimaryLanUrl() {
        List<Map<String, String>> addrs = getLanAddresses();
        return addrs.isEmpty() ? null : addrs.get(0).get("url");
    }

    public int getServerPort() {
        return serverPort;
    }
}
