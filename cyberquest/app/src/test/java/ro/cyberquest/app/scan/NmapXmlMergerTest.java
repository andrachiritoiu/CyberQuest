package ro.cyberquest.app.scan;

import com.cyberquest.engine.NmapXmlParser;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NmapXmlMergerTest {

    @TempDir
    Path tempDir;

    @Test
    void mergesHostsAndTcpUdpPortsIntoOneValidDocument() throws Exception {
        Path tcp = write("tcp.xml", tcpXml());
        Path udp = write("udp.xml", udpXml());
        Path merged = tempDir.resolve("merged.xml");

        new NmapXmlMerger().merge(List.of(tcp, udp), merged);

        String xml = Files.readString(merged);
        assertTrue(xml.contains("<!DOCTYPE nmaprun>"));
        assertDoesNotThrow(() -> new NmapXmlParser().parse(merged));

        Document document = parse(merged);
        assertEquals("nmaprun", document.getDocumentElement().getTagName());
        assertEquals(2, children(document.getDocumentElement(), "scaninfo").size());

        List<Element> hosts = children(document.getDocumentElement(), "host");
        assertEquals(3, hosts.size());
        Element host = findHost(hosts, "192.168.1.5");
        assertNotNull(host);
        assertEquals(2, children(host, "address").size());
        assertNotNull(first(host, "hostnames"));

        Element ports = first(host, "ports");
        assertNotNull(ports);
        List<Element> portElements = children(ports, "port");
        assertEquals(2, portElements.size());
        assertEquals("tcp", portElements.get(0).getAttribute("protocol"));
        assertEquals("80", portElements.get(0).getAttribute("portid"));
        assertEquals("udp", portElements.get(1).getAttribute("protocol"));
        assertEquals("1900", portElements.get(1).getAttribute("portid"));
        assertTrue(children(ports, "extraports").isEmpty());
    }

    @Test
    void hostnameIsPreservedWhenMergingTcpAndUdpReports() throws Exception {
        Path tcp = write("tcp-host.xml", "<nmaprun><host><status state=\"up\"/>"
                + "<address addr=\"192.168.1.10\" addrtype=\"ipv4\"/>"
                + "<hostnames><hostname name=\"printer.lan\"/></hostnames><ports/></host></nmaprun>");
        Path udp = write("udp-host.xml", "<nmaprun><host><status state=\"up\"/>"
                + "<address addr=\"192.168.1.10\" addrtype=\"ipv4\"/><ports/></host></nmaprun>");
        Path merged = tempDir.resolve("merged-hostname.xml");

        new NmapXmlMerger().merge(List.of(tcp, udp), merged);

        assertTrue(Files.readString(merged).contains("printer.lan"));
        assertEquals("printer.lan", new NmapXmlParser().parse(merged).getFirst().hostname());
    }

    @Test
    void duplicateHostsPortsAndScanInfoAreMergedOnce() throws Exception {
        Path tcp = write("tcp.xml", tcpXml());
        Path merged = tempDir.resolve("merged.xml");

        new NmapXmlMerger().merge(List.of(tcp, tcp), merged);

        Document document = parse(merged);
        assertEquals(1, children(document.getDocumentElement(), "scaninfo").size());
        List<Element> hosts = children(document.getDocumentElement(), "host");
        assertEquals(2, hosts.size());
        Element host = findHost(hosts, "192.168.1.5");
        assertNotNull(host);
        assertEquals(1, children(first(host, "ports"), "port").size());
    }

    @Test
    void malformedInputIsRejected() throws Exception {
        Path bad = write("bad.xml", "not xml");
        Path merged = tempDir.resolve("merged.xml");

        assertThrows(NmapScanException.class,
                () -> new NmapXmlMerger().merge(List.of(bad), merged));
    }

    @Test
    void wrongRootIsRejected() throws Exception {
        Path bad = write("wrong.xml", "<foo/>");
        Path merged = tempDir.resolve("merged.xml");

        assertThrows(NmapScanException.class,
                () -> new NmapXmlMerger().merge(List.of(bad), merged));
    }

    @Test
    void emptyInputListIsRejected() {
        assertThrows(NmapScanException.class,
                () -> new NmapXmlMerger().merge(List.of(), tempDir.resolve("merged.xml")));
    }

    private Path write(String name, String content) throws Exception {
        Path path = tempDir.resolve(name);
        Files.writeString(path, content);
        return path;
    }

    private static Document parse(Path path) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", false);
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        return factory.newDocumentBuilder().parse(path.toFile());
    }

    private static List<Element> children(Element parent, String name) {
        List<Element> result = new ArrayList<>();
        NodeList nodes = parent.getChildNodes();
        for (int index = 0; index < nodes.getLength(); index++) {
            Node node = nodes.item(index);
            if (node.getNodeType() == Node.ELEMENT_NODE && name.equals(node.getNodeName())) {
                result.add((Element) node);
            }
        }
        return result;
    }

    private static Element first(Element parent, String name) {
        List<Element> matches = children(parent, name);
        return matches.isEmpty() ? null : matches.get(0);
    }

    private static Element findHost(List<Element> hosts, String ip) {
        for (Element host : hosts) {
            for (Element address : children(host, "address")) {
                if ("ipv4".equals(address.getAttribute("addrtype"))
                        && ip.equals(address.getAttribute("addr"))) {
                    return host;
                }
            }
        }
        return null;
    }

    private static String tcpXml() {
        return """
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE nmaprun>
            <nmaprun scanner="nmap" args="nmap -sS" start="1700000000" version="7.98" xmloutputversion="1.05">
              <scaninfo type="syn" protocol="tcp" numservices="1000" services="1-1000"/>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.5" addrtype="ipv4"/>
                <address addr="AA:BB:CC:DD:EE:01" addrtype="mac"/>
                <hostnames><hostname name="nas" type="PTR"/></hostnames>
                <ports>
                  <extraports state="closed" count="998"/>
                  <port protocol="tcp" portid="80"><state state="open" reason="syn-ack"/><service name="http" product="nginx" version="1.31.8"/><script id="http-title" output="Admin Login"/></port>
                </ports>
              </host>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.6" addrtype="ipv4"/>
                <ports>
                  <port protocol="tcp" portid="22"><state state="open" reason="syn-ack"/><service name="ssh" product="OpenSSH" version="9.7"/></port>
                </ports>
              </host>
              <runstats><finished time="1700000001" timestr="2023-11-14T22:13:21Z" elapsed="1" summary="tcp" exit="success"/><hosts up="2" down="0" total="2"/></runstats>
            </nmaprun>
            """;
    }

    private static String udpXml() {
        return """
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE nmaprun>
            <nmaprun scanner="nmap" args="nmap -sU" start="1700000010" version="7.98" xmloutputversion="1.05">
              <scaninfo type="udp" protocol="udp" numservices="5" services="53,123,161,1900,5353"/>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.5" addrtype="ipv4"/>
                <ports>
                  <port protocol="udp" portid="1900"><state state="open" reason="udp-response"/><service name="upnp" product="MiniUPnP" version="2.1"/></port>
                </ports>
              </host>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.7" addrtype="ipv4"/>
                <ports>
                  <port protocol="udp" portid="161"><state state="open|filtered" reason="no-response"/><service name="snmp"/></port>
                </ports>
              </host>
              <runstats><finished time="1700000011" timestr="2023-11-14T22:13:31Z" elapsed="1" summary="udp" exit="success"/><hosts up="2" down="0" total="2"/></runstats>
            </nmaprun>
            """;
    }
}
