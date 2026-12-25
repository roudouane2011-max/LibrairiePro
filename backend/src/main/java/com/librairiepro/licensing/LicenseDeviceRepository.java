package com.librairiepro.licensing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LicenseDeviceRepository extends JpaRepository<LicenseDevice, Long> {
    List<LicenseDevice> findByLicenseId(Long licenseId);
    Optional<LicenseDevice> findByLicenseIdAndDeviceId(Long licenseId, String deviceId);
    long countByLicenseId(Long licenseId);
}
