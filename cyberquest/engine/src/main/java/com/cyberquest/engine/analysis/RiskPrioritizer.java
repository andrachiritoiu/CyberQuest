package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.MostDangerous;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Project-defined priorities; does not change findings or official scoring. */
public final class RiskPrioritizer {
    private static final Comparator<String> TEXT = Comparator.nullsLast(Comparator.naturalOrder());
    private static final Comparator<Finding> FIX_ORDER = Comparator
            .comparingInt((Finding finding) -> severity(finding.severity())).reversed()
            .thenComparing(Comparator.comparingInt(Finding::points).reversed())
            .thenComparing(Finding::code, TEXT)
            .thenComparing(Finding::port, Comparator.nullsFirst(Comparator.naturalOrder()))
            .thenComparing(Finding::protocol, TEXT)
            .thenComparing(Finding::evidenceId, TEXT)
            .thenComparing(Finding::evidence, TEXT);

    private record Candidate(Device device, long points, int highest, long high, long medium,
                             long low, Finding firstFix) { }

    private static final Comparator<Candidate> DEVICE_ORDER = Comparator
            .comparingLong(Candidate::points).reversed()
            .thenComparing(Comparator.comparingInt(Candidate::highest).reversed())
            .thenComparing(Comparator.comparingLong(Candidate::high).reversed())
            .thenComparing(Comparator.comparingLong(Candidate::medium).reversed())
            .thenComparing(Comparator.comparingLong(Candidate::low).reversed())
            .thenComparing(candidate -> candidate.device().ip(), RiskPrioritizer::compareIps)
            .thenComparing(Candidate::firstFix, FIX_ORDER);

    /** Empty for safe/SSH-only scans. Uses positive-point findings only. */
    public Optional<MostDangerous> select(List<Device> devices) {
        return devices.stream().map(this::candidate).flatMap(Optional::stream).min(DEVICE_ORDER)
                .map(candidate -> new MostDangerous(candidate.device().ip(), candidate.firstFix().code()));
    }

    /** Selects an actual positive-point finding; never synthesizes a code. */
    public Optional<Finding> firstFix(Device device) {
        return device.findings().stream().filter(finding -> finding.points() > 0).min(FIX_ORDER);
    }

    private Optional<Candidate> candidate(Device device) {
        List<Finding> positive = device.findings().stream().filter(finding -> finding.points() > 0).toList();
        if (positive.isEmpty()) {
            return Optional.empty();
        }
        long points = positive.stream().mapToLong(Finding::points).sum();
        int highest = positive.stream().mapToInt(finding -> severity(finding.severity())).max().orElse(0);
        return Optional.of(new Candidate(device, points, highest,
                count(positive, 3), count(positive, 2), count(positive, 1), firstFix(device).orElseThrow()));
    }

    private static long count(List<Finding> findings, int rank) {
        return findings.stream().filter(finding -> severity(finding.severity()) == rank).count();
    }

    private static int severity(String value) {
        if (value == null) {
            return 0;
        }
        return switch (value.toLowerCase(Locale.ROOT)) {
            case "high" -> 3;
            case "medium" -> 2;
            case "low" -> 1;
            default -> 0;
        };
    }

    /**
     * DNS-free literal ordering: valid IPv4 before valid IPv6, unsigned numeric
     * value within a family, then original text for equivalent representations.
     * Invalid/missing IPs follow valid ones; invalid text sorts lexically and null
     * is last. IPv6 zone suffixes are retained for textual ties, not resolved.
     * IPv4 leading zeros, brackets, hostnames, and malformed zones are invalid.
     */
    public static int compareIps(String first, String second) {
        byte[] left = literal(first);
        byte[] right = literal(second);
        if (left == null || right == null) {
            if (left != null) {
                return -1;
            }
            if (right != null) {
                return 1;
            }
            return TEXT.compare(first, second);
        }
        int family = Integer.compare(left.length, right.length);
        if (family != 0) {
            return family;
        }
        int numeric = new BigInteger(1, left).compareTo(new BigInteger(1, right));
        return numeric != 0 ? numeric : TEXT.compare(first, second);
    }

    private static byte[] literal(String value) {
        if (value == null || value.isEmpty()) {
            return null;
        }
        if (!value.contains(":")) {
            return ipv4(value);
        }
        int zone = value.indexOf('%');
        if (zone >= 0) {
            if (!value.substring(zone + 1).matches("[A-Za-z0-9_.-]+")) {
                return null;
            }
            value = value.substring(0, zone);
        }
        // Convert an IPv4 tail to two IPv6 groups without consulting DNS.
        if (value.contains(".")) {
            int colon = value.lastIndexOf(':');
            byte[] tail = ipv4(value.substring(colon + 1));
            if (tail == null) {
                return null;
            }
            value = value.substring(0, colon + 1)
                    + Integer.toHexString((tail[0] & 255) * 256 + (tail[1] & 255)) + ":"
                    + Integer.toHexString((tail[2] & 255) * 256 + (tail[3] & 255));
        }
        int compression = value.indexOf("::");
        if (compression != value.lastIndexOf("::")) {
            return null;
        }
        List<Integer> left = groups(compression < 0 ? value : value.substring(0, compression));
        List<Integer> right = groups(compression < 0 ? "" : value.substring(compression + 2));
        if (left == null || right == null) {
            return null;
        }
        int total = left.size() + right.size();
        if (compression < 0 ? total != 8 : total >= 8) {
            return null;
        }
        byte[] bytes = new byte[16];
        int index = 0;
        for (int group : left) {
            bytes[index++] = (byte) (group >> 8);
            bytes[index++] = (byte) group;
        }
        index = 16 - right.size() * 2;
        for (int group : right) {
            bytes[index++] = (byte) (group >> 8);
            bytes[index++] = (byte) group;
        }
        return bytes;
    }

    private static List<Integer> groups(String value) {
        List<Integer> result = new ArrayList<>();
        if (!value.isEmpty()) {
            for (String part : value.split(":", -1)) {
                if (!part.matches("[0-9a-fA-F]{1,4}")) {
                    return null;
                }
                result.add(Integer.parseInt(part, 16));
            }
        }
        return result;
    }

    private static byte[] ipv4(String value) {
        String[] parts = value.split("\\.", -1);
        if (parts.length != 4) {
            return null;
        }
        byte[] bytes = new byte[4];
        for (int index = 0; index < 4; index++) {
            if (!parts[index].matches("0|[1-9][0-9]{0,2}")) {
                return null;
            }
            int number = Integer.parseInt(parts[index]);
            if (number > 255) {
                return null;
            }
            bytes[index] = (byte) number;
        }
        return bytes;
    }
}
