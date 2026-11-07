package ro.cyberquest.app.scan;

import ro.cyberquest.engine.guard.NetworkContext;

/**
 * Runs one authorized Nmap scan and stores the merged TCP+UDP result as XML.
 *
 * <p>Implementations must call {@code ScopeGuard.check(...)} before starting any
 * process. The caller supplies the context from
 * {@code TeamHotspot.currentContext()} (network + cyberquest.team-name) and the explicit confirmation
 * flag from the request.
 *
 * <p>Intended integration with C's live-scan flow (without changing their files):
 * <pre>
 * NmapScanResult result = nmapRunner.scan(
 *         request.target(),
 *         teamHotspot.currentContext(),
 *         Boolean.TRUE.equals(request.confirm()));
 * byte[] xml = Files.readAllBytes(result.xmlFile());
 * importService.importXml(result.xmlFile().getFileName().toString(), xml);
 * </pre>
 *
 * <p>Guard denials are reported as {@link NmapScanException} with a non-null
 * {@link NmapScanException#decision()}, so the API layer can reuse its existing
 * guard-error mapping. Process failures and timeouts have a null decision.
 */
public interface NmapRunner {

    NmapScanResult scan(String target, NetworkContext context, boolean confirm);
}
