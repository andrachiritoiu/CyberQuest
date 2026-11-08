package ro.cyberquest.app.scan;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;
import org.xml.sax.SAXException;
import org.xml.sax.helpers.DefaultHandler;

/**
 * Adds locally resolved hostname hints to a merged Nmap XML document before the
 * official engine imports it. Hints never create devices: they only name an
 * existing host whose address matches exactly, and an existing Nmap hostname is
 * never overwritten. All names are validated and written through the DOM, so
 * XML escaping is automatic. If anything fails, the original XML is returned.
 */
@Component
public class NmapXmlHostnameEnricher {
    private static final int MAX_HINTS = 64;
    private static final int MAX_HOSTNAME_LENGTH = 253;
    private static final int MAX_JSON_LENGTH = 16_384;

    private final ObjectMapper mapper;

    public NmapXmlHostnameEnricher(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    /** Parses and validates the optional multipart JSON field. */
    public Map<String, String> parseHints(String json) {
        if (json == null || json.isBlank() || json.length() > MAX_JSON_LENGTH) return Map.of();
        try {
            Map<String, String> raw = mapper.readValue(json, new TypeReference<Map<String, String>>() { });
            Map<String, String> clean = new LinkedHashMap<>();
            for (var entry : raw.entrySet()) {
                if (clean.size() >= MAX_HINTS) break;
                String name = cleanHostname(entry.getValue());
                if (isPrivateIpv4(entry.getKey()) && name != null) clean.put(entry.getKey(), name);
            }
            return clean;
        } catch (Exception e) {
            return Map.of();
        }
    }

    public byte[] apply(byte[] xml, Map<String, String> hints) {
        if (xml == null || xml.length == 0 || hints == null || hints.isEmpty()) return xml;
        try {
            Document document = builder().parse(new ByteArrayInputStream(xml));
            if (!"nmaprun".equals(document.getDocumentElement().getNodeName())) return xml;
            boolean changed = false;
            for (Element host : children(document.getDocumentElement(), "host")) {
                String ip = ipv4(host);
                if (ip == null || !hints.containsKey(ip)) continue;
                Element hostnames = firstChild(host, "hostnames");
                if (hostnames != null && hasName(hostnames)) continue;
                if (hostnames == null) {
                    hostnames = document.createElement("hostnames");
                    insertAfterLast(host, hostnames, "status", "address");
                }
                Element hostname = document.createElement("hostname");
                hostname.setAttribute("name", hints.get(ip));
                hostnames.appendChild(hostname);
                changed = true;
            }
            return changed ? serialize(document) : xml;
        } catch (Exception e) {
            // Enrichment is best-effort; the import must still run and surface
            // any real XML problem through the existing parser.
            return xml;
        }
    }

    static boolean isPrivateIpv4(String ip) {
        if (ip == null) return false;
        String[] parts = ip.split("\\.", -1);
        if (parts.length != 4) return false;
        int[] octets = new int[4];
        for (int i = 0; i < 4; i++) {
            if (parts[i].isEmpty() || parts[i].length() > 3) return false;
            try {
                octets[i] = Integer.parseInt(parts[i]);
            } catch (NumberFormatException e) {
                return false;
            }
            if (octets[i] < 0 || octets[i] > 255) return false;
        }
        return octets[0] == 10
                || (octets[0] == 172 && octets[1] >= 16 && octets[1] <= 31)
                || (octets[0] == 192 && octets[1] == 168);
    }

    static String cleanHostname(String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        while (value.endsWith(".")) value = value.substring(0, value.length() - 1);
        if (value.isEmpty() || value.length() > MAX_HOSTNAME_LENGTH) return null;
        if (value.matches("\\d{1,3}(\\.\\d{1,3}){3}")) return null;
        if (!value.matches("[A-Za-z0-9](?:[A-Za-z0-9._-]{0,252})")) return null;
        return value;
    }

    private static String ipv4(Element host) {
        for (Element address : children(host, "address")) {
            if ("ipv4".equals(address.getAttribute("addrtype"))) return address.getAttribute("addr");
        }
        return null;
    }

    private static boolean hasName(Element hostnames) {
        for (Element hostname : children(hostnames, "hostname")) {
            if (!hostname.getAttribute("name").isBlank()) return true;
        }
        return false;
    }

    private static DocumentBuilder builder() throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newDefaultInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", false);
        factory.setValidating(false);
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        DocumentBuilder builder = factory.newDocumentBuilder();
        builder.setEntityResolver((publicId, systemId) -> {
            throw new SAXException("External entities are forbidden.");
        });
        builder.setErrorHandler(new DefaultHandler() {
            @Override public void error(org.xml.sax.SAXParseException error) throws SAXException { throw error; }
            @Override public void fatalError(org.xml.sax.SAXParseException error) throws SAXException { throw error; }
        });
        return builder;
    }

    private static byte[] serialize(Document document) throws Exception {
        TransformerFactory factory = TransformerFactory.newInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        Transformer transformer = factory.newTransformer();
        transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
        transformer.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "no");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        transformer.transform(new DOMSource(document), new StreamResult(out));
        return out.toByteArray();
    }

    private static void insertAfterLast(Element parent, Node child, String... tags) {
        java.util.Set<String> accepted = java.util.Set.of(tags);
        Node last = null;
        for (Node node = parent.getFirstChild(); node != null; node = node.getNextSibling()) {
            if (node.getNodeType() == Node.ELEMENT_NODE && accepted.contains(node.getNodeName())) last = node;
        }
        if (last == null) parent.insertBefore(child, parent.getFirstChild());
        else parent.insertBefore(child, last.getNextSibling());
    }

    private static java.util.List<Element> children(Element parent, String name) {
        java.util.List<Element> result = new java.util.ArrayList<>();
        NodeList nodes = parent.getChildNodes();
        for (int index = 0; index < nodes.getLength(); index++) {
            Node node = nodes.item(index);
            if (node.getNodeType() == Node.ELEMENT_NODE && name.equals(node.getNodeName())) {
                result.add((Element) node);
            }
        }
        return result;
    }

    private static Element firstChild(Element parent, String name) {
        NodeList nodes = parent.getChildNodes();
        for (int index = 0; index < nodes.getLength(); index++) {
            Node node = nodes.item(index);
            if (node.getNodeType() == Node.ELEMENT_NODE && name.equals(node.getNodeName())) {
                return (Element) node;
            }
        }
        return null;
    }
}
