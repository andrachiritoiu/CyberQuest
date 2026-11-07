package ro.cyberquest.app.model;

/** Un port din raspunsul API. Textele (service, product, version, title) vin din fisier: sunt nesigure. */
public record PortView(int port, String protocol, String state, String service, String product, String version,
                       String title) {
}
