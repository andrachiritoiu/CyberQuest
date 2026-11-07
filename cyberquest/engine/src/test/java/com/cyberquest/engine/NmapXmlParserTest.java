package com.cyberquest.engine;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Objects;

/**
 * Dependency-free tests, runnable through main until the team configures Maven.
 * Run from the engine directory; temporary inputs are created under target/.
 * Checks throw AssertionError directly and do not require the JVM -ea flag.
 * Maven Surefire will need an adapter or migration to the team's test framework.
 */
public final class NmapXmlParserTest {
    private static int passed;

    public static void main(String[] args) throws Exception {
        Files.createDirectories(Path.of("target"));
        run("normal XML, version and masked MAC", NmapXmlParserTest::normal);
        run("multiple hosts", NmapXmlParserTest::multipleHosts);
        run("missing optional information", NmapXmlParserTest::missingInformation);
        run("malformed XML", () -> rejects("<nmaprun><host></nmaprun>"));
        run("XXE local file", NmapXmlParserTest::xxe);
        run("valid bare Nmap DOCTYPE", NmapXmlParserTest::bareDoctype);
        run("external DTD references", NmapXmlParserTest::externalDtd);
        run("internal subsets including empty subset", NmapXmlParserTest::internalSubsets);
        run("internal custom entities", NmapXmlParserTest::internalEntities);
        run("parameter entities", NmapXmlParserTest::parameterEntities);
        run("entity expansion attack", NmapXmlParserTest::entityExpansion);
        run("stylesheet processing instructions", NmapXmlParserTest::stylesheet);
        run("UTF-16 DOCTYPE security", NmapXmlParserTest::utf16);
        run("XInclude is not processed", NmapXmlParserTest::xinclude);
        run("IPv6 and dual stack", NmapXmlParserTest::ipv6);
        run("TCP and UDP with same port", NmapXmlParserTest::protocols);
        run("closed, filtered and ambiguous states", NmapXmlParserTest::states);
        run("size limit", () -> rejects(" ".repeat(NmapXmlParser.MAX_XML_BYTES + 1)));
        run("wrong root", () -> rejects("<other/>"));
        run("invalid port numbers", NmapXmlParserTest::invalidPorts);
        run("missing file and null path", NmapXmlParserTest::missingFile);
        run("empty scan and host without IP", NmapXmlParserTest::emptyScan);
        run("invalid MAC is omitted", NmapXmlParserTest::invalidMac);
        run("immutable result", NmapXmlParserTest::immutableResult);
        System.out.println("Passed " + passed + " tests.");
    }

    private static void normal() throws Exception {
        var device = parse("""
                <?xml version="1.0"?>
                <nmaprun><host>
                  <address addr="192.0.2.10" addrtype="ipv4"/>
                  <address addr="AA:BB:CC:DD:EE:FF" addrtype="mac" vendor="Example"/>
                  <hostnames><hostname name="router.example"/></hostnames>
                  <ports><port protocol="tcp" portid="22">
                    <state state="open"/>
                    <service name="ssh" product="OpenSSH" version="9.0" extrainfo="protocol 2.0"/>
                  </port></ports>
                </host></nmaprun>
                """).getFirst();
        equal("192.0.2.10", device.ip());
        equal("router.example", device.hostname());
        equal("Example", device.vendor());
        equal("AA:BB:CC:**:**:**", device.macMasked());
        equal(null, device.deviceType());
        equal(List.of(), device.findings());
        equal(List.of(new Port(22, "tcp", "open", "ssh", "OpenSSH 9.0 protocol 2.0")), device.ports());
    }

    private static void multipleHosts() throws Exception {
        var devices = parse("<nmaprun>" + host("192.0.2.1", "ipv4", "")
                + host("192.0.2.2", "ipv4", "") + "</nmaprun>");
        equal(List.of("192.0.2.1", "192.0.2.2"), devices.stream().map(Device::ip).toList());
    }

    private static void missingInformation() throws Exception {
        var device = parse(scan("<ports><port portid=\"80\" protocol=\"tcp\"/>"
                + "<port portid=\"443\" protocol=\"tcp\"><service name=\"https\"/>"
                + "</port></ports>")).getFirst();
        equal(null, device.hostname());
        equal(null, device.vendor());
        equal(null, device.macMasked());
        equal(new Port(80, "tcp", null, null, null), device.ports().getFirst());
        equal(new Port(443, "tcp", null, "https", null), device.ports().get(1));
    }

    private static void xxe() throws Exception {
        Path secret = Files.createTempFile(Path.of("target"), "xxe-secret-", ".txt");
        try {
            Files.writeString(secret, "PRIVATE_TEST_VALUE");
            rejects("<!DOCTYPE nmaprun [<!ENTITY leak SYSTEM \"" + secret.toUri()
                    + "\">]><nmaprun>&leak;</nmaprun>");
            rejects("<!DOCTYPE nmaprun [<!ENTITY local 'expanded'>]><nmaprun>&local;</nmaprun>");
        } finally {
            Files.deleteIfExists(secret);
        }
    }

    private static void ipv6() throws Exception {
        var devices = parse("<nmaprun>" + host("2001:db8::1", "ipv6", "")
                + host("192.0.2.2", "ipv4",
                "<address addrtype=\"ipv6\" addr=\"2001:db8::2\"/>")
                + host("2001:db8::3", "ipv6", "<address addrtype=\"ipv4\" addr=\"192.0.2.3\"/>"
                + "<ports>" + port("22", "tcp", "open") + "</ports>") + "</nmaprun>");
        equal(List.of("2001:db8::1", "192.0.2.2", "192.0.2.3"),
                devices.stream().map(Device::ip).toList());
        equal(List.of(new Port(22, "tcp", "open", null, null)), devices.get(2).ports());
    }

    private static void bareDoctype() throws Exception {
        var expected = parse(scan(""));
        equal(expected, parse("<?xml version=\"1.0\"?><!DOCTYPE nmaprun>" + scan("")));
        equal(expected, parse("<!DOCTYPE\n\tnmaprun \r\n>" + scan("")));
        equal(List.of(), parse("<!DOCTYPE nmaprun><nmaprun/>"));
        rejects("<!DOCTYPE other><nmaprun/>");
    }

    private static void externalDtd() throws Exception {
        for (String declaration : List.of(
                "<!DOCTYPE nmaprun SYSTEM 'http://127.0.0.1:9/nmap.dtd'>",
                "<!DOCTYPE nmaprun SYSTEM 'file:///not-present/nmap.dtd'>",
                "<!DOCTYPE nmaprun SYSTEM 'nmap.dtd'>",
                "<!DOCTYPE nmaprun PUBLIC '-//NMAP//DTD NMAP//EN' 'https://example.invalid/nmap.dtd'>")) {
            forbiddenDoctype(declaration + scan(""));
        }
    }

    private static void internalSubsets() throws Exception {
        forbiddenDoctype("<!DOCTYPE nmaprun []>" + scan(""));
        forbiddenDoctype("<!DOCTYPE nmaprun [<!-- comment only -->]>" + scan(""));
        forbiddenDoctype("<!DOCTYPE nmaprun [<!ELEMENT nmaprun ANY>]>" + scan(""));
    }

    private static void internalEntities() throws Exception {
        forbiddenDoctype("<!DOCTYPE nmaprun [<!ENTITY value '192.0.2.50'>]>"
                + "<nmaprun><host><address addrtype='ipv4' addr='&value;'/></host></nmaprun>");
    }

    private static void parameterEntities() throws Exception {
        forbiddenDoctype("<!DOCTYPE nmaprun [<!ENTITY % remote SYSTEM "
                + "'http://127.0.0.1:9/evil.dtd'>%remote;]>" + scan(""));
        forbiddenDoctype("<!DOCTYPE nmaprun [<!ENTITY % local '<!ELEMENT nmaprun ANY>'>"
                + "%local;]>" + scan(""));
    }

    private static void entityExpansion() throws Exception {
        forbiddenDoctype("<!DOCTYPE nmaprun [<!ENTITY a '1234567890'>"
                + "<!ENTITY b '&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;'>"
                + "<!ENTITY c '&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;'>]>"
                + "<nmaprun>&c;</nmaprun>");
    }

    private static void stylesheet() throws Exception {
        String instruction = "<?xml-stylesheet type='text/xsl' href='http://127.0.0.1:9/nmap.xsl'?>";
        equal(parse(scan("")), parse("<?xml version='1.0'?>" + instruction
                + "<!-- <!DOCTYPE fake [not an actual declaration]> -->"
                + "<!DOCTYPE nmaprun>" + scan("")));
        equal(parse(scan("")), parse(instruction + scan("")));
        // A processing instruction must not conceal a later unsafe declaration.
        forbiddenDoctype(instruction + "<!DOCTYPE nmaprun []>" + scan(""));
    }

    private static void utf16() throws Exception {
        String prolog = "<?xml version='1.0' encoding='UTF-16'?>";
        equal(parse(scan("")), parseBytes((prolog + "<!DOCTYPE nmaprun>" + scan(""))
                .getBytes(StandardCharsets.UTF_16)));
        expectParsingError(() -> parseBytes((prolog + "<!DOCTYPE nmaprun []>" + scan(""))
                .getBytes(StandardCharsets.UTF_16)));
    }

    private static void xinclude() throws Exception {
        equal(List.of(), parse("<nmaprun xmlns:xi='http://www.w3.org/2001/XInclude'>"
                + "<xi:include href='file:///not-present/hosts.xml' parse='xml'/></nmaprun>"));
    }

    private static void forbiddenDoctype(String xml) throws Exception {
        try {
            parse(xml);
        } catch (NmapParseException expected) {
            // Proves rejection happened in the declaration check, before DOM
            // parsing, rather than because a referenced resource was unavailable.
            equal("Only a bare <!DOCTYPE nmaprun> is permitted.", expected.getMessage());
            return;
        }
        throw new AssertionError("Expected the unsafe DOCTYPE to be rejected");
    }

    private static void protocols() throws Exception {
        var ports = parse(scan("<ports>" + port("53", "tcp", "open")
                + port("53", "udp", "open") + "</ports>")).getFirst().ports();
        equal(List.of(new Port(53, "tcp", "open", null, null),
                new Port(53, "udp", "open", null, null)), ports);
    }

    private static void states() throws Exception {
        var ports = parse(scan("<ports>" + port("80", "tcp", "closed")
                + port("81", "tcp", "filtered") + port("82", "udp", "open|filtered")
                + "</ports>")).getFirst().ports();
        equal(List.of("closed", "filtered", "open|filtered"), ports.stream().map(Port::state).toList());
    }

    private static void invalidPorts() throws Exception {
        for (String number : List.of("abc", "-1", "65536", "")) {
            rejects(scan("<ports>" + port(number, "tcp", "open") + "</ports>"));
        }
    }

    private static void missingFile() throws Exception {
        var parser = new NmapXmlParser();
        Path absent = Files.createTempFile(Path.of("target"), "missing-", ".xml");
        Files.delete(absent);
        expectParsingError(() -> parser.parse(absent));
        expectParsingError(() -> parser.parse(null));
    }

    private static void emptyScan() throws Exception {
        equal(List.of(), parse("<nmaprun/>"));
        equal(List.of(), parse("<nmaprun><host><address addrtype=\"mac\" "
                + "addr=\"AA:BB:CC:DD:EE:FF\"/></host></nmaprun>"));
    }

    private static void invalidMac() throws Exception {
        equal(null, parse(scan("<address addrtype=\"mac\" addr=\"not-a-mac\"/>"))
                .getFirst().macMasked());
    }

    private static void immutableResult() throws Exception {
        var devices = parse(scan("<ports>" + port("80", "tcp", "open") + "</ports>"));
        expectImmutable(devices::clear);
        expectImmutable(devices.getFirst().ports()::clear);
    }

    private static String scan(String body) {
        return "<nmaprun>" + host("192.0.2.1", "ipv4", body) + "</nmaprun>";
    }

    private static String host(String ip, String type, String body) {
        return "<host><address addr=\"" + ip + "\" addrtype=\"" + type + "\"/>" + body + "</host>";
    }

    private static String port(String number, String protocol, String state) {
        return "<port portid=\"" + number + "\" protocol=\"" + protocol
                + "\"><state state=\"" + state + "\"/></port>";
    }

    private static List<Device> parse(String xml) throws Exception {
        return parseBytes(xml.getBytes(StandardCharsets.UTF_8));
    }

    private static List<Device> parseBytes(byte[] xml) throws Exception {
        Path input = Files.createTempFile(Path.of("target"), "nmap-test-", ".xml");
        try {
            Files.write(input, xml);
            return new NmapXmlParser().parse(input);
        } finally {
            Files.deleteIfExists(input);
        }
    }

    private static void rejects(String xml) throws Exception {
        expectParsingError(() -> parse(xml));
    }

    private static void expectParsingError(CheckedRunnable action) throws Exception {
        try {
            action.run();
        } catch (NmapParseException expected) {
            return;
        }
        throw new AssertionError("Expected a controlled NmapParseException");
    }

    private static void expectImmutable(Runnable action) {
        try {
            action.run();
        } catch (UnsupportedOperationException expected) {
            return;
        }
        throw new AssertionError("Expected an immutable list");
    }

    private static void equal(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) {
            throw new AssertionError("Expected " + expected + ", got " + actual);
        }
    }

    private static void run(String name, CheckedRunnable test) throws Exception {
        test.run();
        passed++;
        System.out.println("PASS: " + name);
    }

    @FunctionalInterface
    private interface CheckedRunnable {
        void run() throws Exception;
    }
}
