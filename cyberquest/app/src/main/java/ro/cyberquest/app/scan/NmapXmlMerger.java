package ro.cyberquest.app.scan;

import com.cyberquest.engine.NmapXmlParser;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NamedNodeMap;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;
import org.xml.sax.SAXException;
import org.xml.sax.helpers.DefaultHandler;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.parsers.ParserConfigurationException;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerException;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Merges the TCP and UDP Nmap XML reports into one nmaprun document.
 *
 * <p>This is the Java equivalent of the existing {@code lab/merge_nmap_xml.py}
 * lab script, which is not packaged in the Spring application. Hosts are merged
 * by IPv4 address; ports are de-duplicated by protocol and port number, sorted
 * TCP-first, and {@code extraports} summaries are dropped. XML parsing has
 * external entities and external DTDs disabled.
 */
@Component
public class NmapXmlMerger {

    public void merge(List<Path> inputs, Path output) {
        if (inputs == null || inputs.isEmpty()) {
            throw new NmapScanException("At least one Nmap XML input is required.");
        }
        if (output == null) {
            throw new NmapScanException("An output path is required.");
        }
        try {
            List<Document> documents = new ArrayList<>();
            for (Path input : inputs) {
                documents.add(parse(input));
            }
            write(build(documents), output);
        } catch (NmapScanException e) {
            throw e;
        } catch (RuntimeException e) {
            throw NmapScanException.failed("Could not merge Nmap XML: " + e.getMessage(), e);
        }
    }

    private static Document parse(Path input) {
        try {
            if (Files.size(input) > NmapXmlParser.MAX_XML_BYTES) {
                throw new NmapScanException("Nmap XML exceeds the 10 MiB limit: " + input);
            }
            byte[] bytes = Files.readAllBytes(input);
            Document document = builder().parse(new ByteArrayInputStream(bytes));
            if (!"nmaprun".equals(document.getDocumentElement().getTagName())) {
                throw new NmapScanException("Expected an nmaprun root element in " + input);
            }
            return document;
        } catch (NmapScanException e) {
            throw e;
        } catch (IOException | SAXException | ParserConfigurationException
                 | IllegalArgumentException | SecurityException e) {
            throw NmapScanException.failed(
                    "Could not read Nmap XML " + input + ": " + e.getMessage(), e);
        }
    }

    private static DocumentBuilder builder() throws ParserConfigurationException {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newDefaultInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        // Nmap XML carries a bare <!DOCTYPE nmaprun>; external access stays off.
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
            @Override
            public void error(org.xml.sax.SAXParseException error) throws SAXException {
                throw error;
            }

            @Override
            public void fatalError(org.xml.sax.SAXParseException error) throws SAXException {
                throw error;
            }
        });
        return builder;
    }

    private static Document newDocument() {
        try {
            return builder().newDocument();
        } catch (ParserConfigurationException e) {
            throw NmapScanException.failed(
                    "Could not configure XML output: " + e.getMessage(), e);
        }
    }

    private static Document build(List<Document> documents) {
        Document output = newDocument();
        Element root = output.createElement("nmaprun");
        copyAttributes(documents.get(0).getDocumentElement(), root);
        output.appendChild(root);

        Set<String> scaninfos = new LinkedHashSet<>();
        for (Document document : documents) {
            for (Element scaninfo : children(document.getDocumentElement(), "scaninfo")) {
                String key = attribute(scaninfo, "type") + "|"
                        + attribute(scaninfo, "protocol") + "|"
                        + attribute(scaninfo, "services");
                if (scaninfos.add(key)) {
                    root.appendChild(output.importNode(scaninfo, true));
                }
            }
        }

        Map<String, Element> hosts = new LinkedHashMap<>();
        int unknown = 0;
        for (Document document : documents) {
            for (Element host : children(document.getDocumentElement(), "host")) {
                if (explicitlyNotUp(host)) {
                    // A host reported as down (e.g. by a discovery pass) is not a device: never import it.
                    continue;
                }
                String key = hostKey(host);
                if (key == null) {
                    key = "unknown:" + unknown++;
                }
                Element existing = hosts.get(key);
                if (existing == null) {
                    Element imported = (Element) output.importNode(host, true);
                    removeExtraportsFromHost(imported);
                    hosts.put(key, imported);
                } else {
                    mergeHost(existing, host, output);
                }
            }
        }
        // Deterministic order independent of Nmap's completion order: IPv4 numerically, then the rest
        // in first-seen order. The parser does not depend on host order.
        List<Map.Entry<String, Element>> ordered = new ArrayList<>(hosts.entrySet());
        ordered.sort(Comparator.comparingLong((Map.Entry<String, Element> e) -> ipv4Rank(e.getKey())));
        for (Map.Entry<String, Element> entry : ordered) {
            root.appendChild(entry.getValue());
        }

        int up = 0;
        for (Element host : hosts.values()) {
            Element status = firstChild(host, "status");
            if (status != null && "up".equals(status.getAttribute("state"))) {
                up++;
            }
        }

        Instant now = Instant.now();
        Element runstats = output.createElement("runstats");
        Element finished = output.createElement("finished");
        finished.setAttribute("time", Long.toString(now.getEpochSecond()));
        finished.setAttribute("timestr", now.toString());
        finished.setAttribute("elapsed", "0");
        finished.setAttribute("summary", "merged by NmapXmlMerger");
        finished.setAttribute("exit", "success");
        runstats.appendChild(finished);
        Element counts = output.createElement("hosts");
        counts.setAttribute("up", Integer.toString(up));
        counts.setAttribute("down", Integer.toString(hosts.size() - up));
        counts.setAttribute("total", Integer.toString(hosts.size()));
        runstats.appendChild(counts);
        root.appendChild(runstats);
        return output;
    }

    private static boolean explicitlyNotUp(Element host) {
        Element status = firstChild(host, "status");
        return status != null && status.hasAttribute("state") && !"up".equals(status.getAttribute("state"));
    }

    /** IPv4 keys sort numerically; any other key sorts after them (stable sort keeps first-seen order). */
    private static long ipv4Rank(String key) {
        if (key != null && key.startsWith("ipv4:")) {
            String[] parts = key.substring(5).split("\\.");
            if (parts.length == 4) {
                try {
                    long value = 0;
                    for (String part : parts) {
                        int octet = Integer.parseInt(part);
                        if (octet < 0 || octet > 255) {
                            return Long.MAX_VALUE;
                        }
                        value = value * 256 + octet;
                    }
                    return value;
                } catch (NumberFormatException ignored) {
                    return Long.MAX_VALUE;
                }
            }
        }
        return Long.MAX_VALUE;
    }

    /**
     * IPv4 addresses of hosts reported as up in one Nmap XML file (for example the ARP discovery pass),
     * sorted numerically. Same hardened parsing and size limit as {@link #merge}.
     */
    public List<String> upHostAddresses(Path xml) {
        Document document = parse(xml);
        List<String> addresses = new ArrayList<>();
        for (Element host : children(document.getDocumentElement(), "host")) {
            Element status = firstChild(host, "status");
            if (status == null || !"up".equals(status.getAttribute("state"))) {
                continue;
            }
            String key = hostKey(host);
            if (key != null && key.startsWith("ipv4:") && ipv4Rank(key) != Long.MAX_VALUE) {
                addresses.add(key.substring(5));
            }
        }
        addresses.sort(Comparator.comparingLong(address -> ipv4Rank("ipv4:" + address)));
        return List.copyOf(new LinkedHashSet<>(addresses));
    }

    private static void mergeHost(Element existing, Element source, Document output) {
        mergeStatus(existing, source, output);
        mergeAddresses(existing, source, output);
        mergeHostnames(existing, source, output);
        mergePorts(existing, source, output);
    }

    private static void mergeStatus(Element existing, Element source, Document output) {
        Element current = firstChild(existing, "status");
        Element incoming = firstChild(source, "status");
        if (incoming == null) {
            return;
        }
        if (current == null) {
            existing.insertBefore(output.importNode(incoming, true), existing.getFirstChild());
        } else if (!"up".equals(current.getAttribute("state"))
                && "up".equals(incoming.getAttribute("state"))) {
            existing.replaceChild(output.importNode(incoming, true), current);
        }
    }

    private static void mergeAddresses(Element existing, Element source, Document output) {
        Set<String> seen = new LinkedHashSet<>();
        for (Element address : children(existing, "address")) {
            seen.add(attribute(address, "addrtype") + "|" + attribute(address, "addr"));
        }
        for (Element address : children(source, "address")) {
            String key = attribute(address, "addrtype") + "|" + attribute(address, "addr");
            if (seen.add(key)) {
                insertAfterLast(existing, output.importNode(address, true), "status", "address");
            }
        }
    }

    private static void mergeHostnames(Element existing, Element source, Document output) {
        Element sourceHostnames = firstChild(source, "hostnames");
        if (sourceHostnames == null) {
            return;
        }
        Element target = firstChild(existing, "hostnames");
        if (target == null) {
            target = (Element) output.importNode(sourceHostnames, true);
            insertAfterLast(existing, target, "status", "address");
            return;
        }
        Set<String> names = new LinkedHashSet<>();
        for (Element hostname : children(target, "hostname")) {
            names.add(attribute(hostname, "name"));
        }
        for (Element hostname : children(sourceHostnames, "hostname")) {
            if (names.add(attribute(hostname, "name"))) {
                target.appendChild(output.importNode(hostname, true));
            }
        }
    }

    private static void mergePorts(Element existing, Element source, Document output) {
        Element sourcePorts = firstChild(source, "ports");
        if (sourcePorts == null) {
            return;
        }
        Element target = firstChild(existing, "ports");
        if (target == null) {
            target = (Element) output.importNode(sourcePorts, true);
            removeExtraportsFromPorts(target);
            insertAfterLast(existing, target, "status", "address", "hostnames");
        } else {
            removeExtraportsFromPorts(target);
            Set<String> keys = portKeys(target);
            for (Element port : children(sourcePorts, "port")) {
                if (keys.add(portKey(port))) {
                    target.appendChild(output.importNode(port, true));
                }
            }
        }
        sortPorts(target);
    }

    private static void sortPorts(Element ports) {
        List<Element> ordered = children(ports, "port");
        for (Element port : ordered) {
            ports.removeChild(port);
        }
        ordered.sort(Comparator
                .comparingInt((Element port) -> protocolRank(attribute(port, "protocol")))
                .thenComparingInt(NmapXmlMerger::portNumber));
        for (Element port : ordered) {
            ports.appendChild(port);
        }
    }

    private static Set<String> portKeys(Element ports) {
        Set<String> keys = new LinkedHashSet<>();
        for (Element port : children(ports, "port")) {
            keys.add(portKey(port));
        }
        return keys;
    }

    private static String portKey(Element port) {
        return attribute(port, "protocol") + "|" + attribute(port, "portid");
    }

    private static int protocolRank(String protocol) {
        return "tcp".equals(protocol) ? 0 : "udp".equals(protocol) ? 1 : 2;
    }

    private static int portNumber(Element port) {
        try {
            return Integer.parseInt(attribute(port, "portid"));
        } catch (NumberFormatException e) {
            return Integer.MAX_VALUE;
        }
    }

    private static void removeExtraportsFromHost(Element host) {
        Element ports = firstChild(host, "ports");
        if (ports != null) {
            removeExtraportsFromPorts(ports);
        }
    }

    private static void removeExtraportsFromPorts(Element ports) {
        for (Element extra : children(ports, "extraports")) {
            ports.removeChild(extra);
        }
    }

    private static String hostKey(Element host) {
        for (Element address : children(host, "address")) {
            if ("ipv4".equals(attribute(address, "addrtype"))) {
                return "ipv4:" + attribute(address, "addr");
            }
        }
        for (Element address : children(host, "address")) {
            return "address:" + attribute(address, "addrtype") + ":" + attribute(address, "addr");
        }
        Element hostnames = firstChild(host, "hostnames");
        if (hostnames != null) {
            for (Element hostname : children(hostnames, "hostname")) {
                return "hostname:" + attribute(hostname, "name");
            }
        }
        return null;
    }

    private static void insertAfterLast(Element parent, Node child, String... tags) {
        Set<String> accepted = Set.of(tags);
        Node last = null;
        for (Node node = parent.getFirstChild(); node != null; node = node.getNextSibling()) {
            if (node.getNodeType() == Node.ELEMENT_NODE && accepted.contains(node.getNodeName())) {
                last = node;
            }
        }
        if (last == null) {
            parent.insertBefore(child, parent.getFirstChild());
        } else {
            parent.insertBefore(child, last.getNextSibling());
        }
    }

    private static void copyAttributes(Element source, Element target) {
        NamedNodeMap attributes = source.getAttributes();
        for (int index = 0; index < attributes.getLength(); index++) {
            Node attribute = attributes.item(index);
            target.setAttribute(attribute.getNodeName(), attribute.getNodeValue());
        }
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

    private static String attribute(Element element, String name) {
        return element.hasAttribute(name) ? element.getAttribute(name) : "";
    }

    private static void write(Document document, Path output) {
        try {
            TransformerFactory factory = TransformerFactory.newDefaultInstance();
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_STYLESHEET, "");
            Transformer transformer = factory.newTransformer();
            transformer.setOutputProperty(OutputKeys.ENCODING, StandardCharsets.UTF_8.name());
            transformer.setOutputProperty(OutputKeys.INDENT, "yes");
            transformer.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "no");
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            transformer.transform(new DOMSource(document), new StreamResult(buffer));
            String xml = buffer.toString(StandardCharsets.UTF_8);
            int declarationEnd = xml.indexOf("?>");
            if (declarationEnd >= 0) {
                xml = xml.substring(0, declarationEnd + 2)
                        + "\n<!DOCTYPE nmaprun>"
                        + xml.substring(declarationEnd + 2);
            } else {
                xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE nmaprun>\n" + xml;
            }
            Path parent = output.toAbsolutePath().getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            Files.writeString(output, xml, StandardCharsets.UTF_8);
        } catch (TransformerException | IOException | IllegalArgumentException | SecurityException e) {
            throw NmapScanException.failed(
                    "Could not write merged Nmap XML: " + e.getMessage(), e);
        }
    }
}
