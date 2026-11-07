package ro.cyberquest.app.model;

/**
 * Un port din raspunsul API. Textele (service, product, version, title, tunnel) vin din fisier: sunt nesigure.
 * {@code version} = atributul version al serviciului nmap; {@code title} = scriptul http-title;
 * {@code tunnel} = ex. "ssl" pentru HTTPS.
 */
public record PortView(int port, String protocol, String state, String service, String product, String version,
                       String title, String tunnel) {
}
