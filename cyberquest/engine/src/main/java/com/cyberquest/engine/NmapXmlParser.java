package com.cyberquest.engine;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.parsers.ParserConfigurationException;
import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.xml.sax.SAXException;
import org.xml.sax.SAXParseException;
import org.xml.sax.helpers.DefaultHandler;

/**
 * Parses Nmap XML without performing analysis or scoring. Instances are stateless.
 * Only a bare nmaprun DOCTYPE is accepted; DTD content is never loaded.
 */
public final class NmapXmlParser {
    /** Maximum input size: 10 MiB. Reads are bounded even if a file grows. */
    public static final int MAX_XML_BYTES = 10 * 1024 * 1024;

    /**
     * Returns immutable device entries in document order, one per addressed host.
     * Hosts without an IPv4/IPv6 address are skipped. IPv4 is preferred over IPv6;
     * secondary addresses cannot be preserved in the current Device contract.
     * Missing optional text is null; findings are always empty.
     * Service version combines product, version, and extrainfo, in that order.
     * Structured service metadata comes only from service attributes. HTTP title
     * comes only from the first nonblank output of a direct port-level script
     * whose id is http-title. No network requests or metadata inference occur.
     * MAC addresses retain only their first three octets; invalid MACs are omitted.
     *
     * @throws NmapParseException if input cannot be safely read or parsed
     */
    public List<Device> parse(Path file) throws NmapParseException {
        if (file == null) {
            throw new NmapParseException("An XML file path is required.");
        }
        try {
            // Do not block on named pipes or read devices such as /dev/zero.
            // Follow symlinks to regular files, as ordinary scan-file inputs do.
            if (!Files.isRegularFile(file)) {
                throw new NmapParseException("Input must be a readable regular XML file.");
            }
            byte[] bytes;
            try (var input = Files.newInputStream(file)) {
                bytes = input.readNBytes(MAX_XML_BYTES + 1);
            }
            if (bytes.length > MAX_XML_BYTES) {
                throw new NmapParseException("Nmap XML exceeds the 10 MiB limit.");
            }
            checkDoctype(bytes);
            var factory = DocumentBuilderFactory.newDefaultInstance();
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            // Preflight permits only the bare declaration, before DOM parsing.
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", false);
            factory.setValidating(false);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
            factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            var builder = factory.newDocumentBuilder();
            builder.setEntityResolver((publicId, systemId) -> {
                throw new SAXException("External entities are forbidden.");
            });
            builder.setErrorHandler(new DefaultHandler() {
                @Override
                public void error(SAXParseException error) throws SAXException {
                    throw error;
                }

                @Override
                public void fatalError(SAXParseException error) throws SAXException {
                    throw error;
                }
            });
            var root = builder.parse(new ByteArrayInputStream(bytes)).getDocumentElement();
            if (!"nmaprun".equals(root.getTagName())) {
                throw new NmapParseException("Expected an nmaprun root element.");
            }
            List<Device> devices = new ArrayList<>();
            for (var host : children(root, "host")) {
                Device device = parseHost(host);
                if (device != null) {
                    devices.add(device);
                }
            }
            return List.copyOf(devices);
        } catch (IOException | SAXException | ParserConfigurationException | XMLStreamException
                 | IllegalArgumentException | SecurityException error) {
            throw new NmapParseException("Unable to read or safely parse Nmap XML.", error);
        }
    }

    /**
     * Inspect the XML prolog with DTD processing and external access disabled.
     * StAX handles encoding, comments, and processing instructions. Its DTD event
     * exposes the declaration text, which must contain only the bare root name.
     * No input is stripped or rewritten; DOM receives the same checked bytes.
     */
    private static void checkDoctype(byte[] bytes) throws XMLStreamException, NmapParseException {
        var factory = XMLInputFactory.newDefaultFactory();
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        factory.setProperty(XMLInputFactory.IS_REPLACING_ENTITY_REFERENCES, false);
        factory.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setXMLResolver((publicId, systemId, baseUri, namespace) -> {
            throw new XMLStreamException("External XML resources are forbidden.");
        });
        var reader = factory.createXMLStreamReader(new ByteArrayInputStream(bytes));
        try {
            while (reader.hasNext()) {
                int event = reader.next();
                if (event == XMLStreamConstants.DTD && !isBareNmapDoctype(reader.getText())) {
                    throw new NmapParseException("Only a bare <!DOCTYPE nmaprun> is permitted.");
                }
                if (event == XMLStreamConstants.START_ELEMENT) {
                    return;
                }
            }
        } finally {
            reader.close();
        }
    }

    private static boolean isBareNmapDoctype(String declaration) {
        String prefix = "<!DOCTYPE";
        if (declaration == null || !declaration.startsWith(prefix)) {
            return false;
        }
        int index = prefix.length();
        int nameStart = skipXmlWhitespace(declaration, index);
        if (nameStart == index || !declaration.startsWith("nmaprun", nameStart)) {
            return false;
        }
        int end = skipXmlWhitespace(declaration, nameStart + "nmaprun".length());
        return end == declaration.length() - 1 && declaration.charAt(end) == '>';
    }

    private static int skipXmlWhitespace(String text, int index) {
        while (index < text.length()) {
            char value = text.charAt(index);
            if (value != ' ' && value != '\t' && value != '\r' && value != '\n') {
                break;
            }
            index++;
        }
        return index;
    }

    private static Device parseHost(Element host) throws NmapParseException {
        String ipv4 = null;
        String ipv6 = null;
        String mac = null;
        String vendor = null;
        for (var address : children(host, "address")) {
            String type = attribute(address, "addrtype");
            String value = attribute(address, "addr");
            if ("ipv4".equals(type) && ipv4 == null) {
                ipv4 = value;
            } else if ("ipv6".equals(type) && ipv6 == null) {
                ipv6 = value;
            } else if ("mac".equals(type)) {
                mac = maskMac(value);
                vendor = attribute(address, "vendor");
            }
        }
        String hostname = null;
        for (var names : children(host, "hostnames")) {
            for (var name : children(names, "hostname")) {
                if (hostname == null) {
                    hostname = safeHostname(attribute(name, "name"));
                }
            }
        }
        List<Port> ports = new ArrayList<>();
        for (var container : children(host, "ports")) {
            for (var port : children(container, "port")) {
                String protocol = attribute(port, "protocol");
                if (!"tcp".equals(protocol) && !"udp".equals(protocol)) {
                    continue;
                }
                int number;
                try {
                    number = Integer.parseInt(attribute(port, "portid"));
                } catch (NumberFormatException error) {
                    throw new NmapParseException("Invalid Nmap port number.", error);
                }
                if (number < 0 || number > 65535) {
                    throw new NmapParseException("Nmap port number is outside 0–65535.");
                }
                var state = first(port, "state");
                var service = first(port, "service");
                List<String> version = new ArrayList<>();
                for (String field : List.of("product", "version", "extrainfo")) {
                    String value = attribute(service, field);
                    if (value != null) {
                        version.add(value);
                    }
                }
                ports.add(new Port(number, protocol, attribute(state, "state"),
                        attribute(service, "name"),
                        version.isEmpty() ? null : String.join(" ", version),
                        httpTitle(port), attribute(service, "tunnel"),
                        attribute(service, "product"), attribute(service, "version")));
            }
        }
        String ip = ipv4 != null ? ipv4 : ipv6;
        return ip == null ? null : new Device(ip, hostname, vendor, mac, null, ports, List.of());
    }

    /** Blank or overlong names are treated as missing; text is never interpreted as markup. */
    private static String safeHostname(String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        if (value.isEmpty() || value.length() > 253) return null;
        return value;
    }

    private static String maskMac(String mac) {
        if (mac == null || !mac.matches("(?i)[0-9a-f]{2}([:-][0-9a-f]{2}){5}")) {
            return null;
        }
        String[] octets = mac.split("[:-]");
        return String.join(":", octets[0], octets[1], octets[2], "**", "**", "**");
    }

    private static String httpTitle(Element port) {
        for (var script : children(port, "script")) {
            if ("http-title".equals(attribute(script, "id"))) {
                String output = attribute(script, "output");
                if (output != null) {
                    return output;
                }
            }
        }
        return null;
    }

    private static String attribute(Element element, String name) {
        if (element == null) {
            return null;
        }
        String value = element.getAttribute(name).trim();
        return value.isEmpty() ? null : value;
    }

    private static Element first(Element parent, String name) {
        var matches = children(parent, name);
        return matches.isEmpty() ? null : matches.getFirst();
    }

    private static List<Element> children(Element parent, String name) {
        List<Element> matches = new ArrayList<>();
        for (Node child = parent.getFirstChild(); child != null; child = child.getNextSibling()) {
            if (child instanceof Element element && name.equals(element.getTagName())) {
                matches.add(element);
            }
        }
        return matches;
    }
}
