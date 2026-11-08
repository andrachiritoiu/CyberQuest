package ro.cyberquest.agent;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;

/**
 * Best-effort POSIX permission hardening for raw Nmap XML. Raw reports can
 * contain real MAC addresses and hostnames, so the scan directory is private to
 * the current user and each report is owner-only. Non-POSIX file systems simply
 * keep their platform defaults; failures never block a scan.
 */
final class SensitiveFiles {
    private SensitiveFiles() { }

    static void directory(Path path) {
        set(path, "rwx------");
    }

    static void file(Path path) {
        set(path, "rw-------");
    }

    private static void set(Path path, String permissions) {
        try {
            if (Files.exists(path)) {
                Files.setPosixFilePermissions(path, PosixFilePermissions.fromString(permissions));
            }
        } catch (Exception ignored) {
            // Windows/unsupported file systems: the default ACL still applies.
        }
    }
}
