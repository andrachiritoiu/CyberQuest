package ro.cyberquest.app.live;

import org.springframework.context.annotation.Primary;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.scan.NmapRunner;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapScanResult;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

/**
 * In TOATE testele inlocuieste ProcessNmapRunner: niciun test nu porneste nmap real
 * (pe laptopul Ubuntu, cu nmap instalat, ./mvnw test ar fi scanat altfel o retea).
 * Pastreaza verificarea ScopeGuard, ca runner-ul real. Implicit "scaneaza" xml/lab-small.xml.
 */
@Component
@Primary
public class FakeNmapRunner implements NmapRunner {

    private volatile String resource = "xml/lab-small.xml";
    private volatile Supplier<RuntimeException> failure;
    private volatile CountDownLatch gate;

    private final java.util.concurrent.atomic.AtomicInteger calls = new java.util.concurrent.atomic.AtomicInteger();
    private volatile String lastTarget;
    private volatile NmapScanResult.Discovery discovery = NmapScanResult.Discovery.disabled();

    public void reset() {
        resource = "xml/lab-small.xml";
        failure = null;
        gate = null;
        calls.set(0);
        lastTarget = null;
        discovery = NmapScanResult.Discovery.disabled();
    }

    /** Rezumatul etapei de descoperire ARP raportat de scanarea urmatoare (ex. un avertisment). */
    public void willReportDiscovery(NmapScanResult.Discovery d) {
        discovery = d;
    }

    /** De cate ori a fost apelat scan(...) de la ultimul reset (A8: refuzurile nu ajung niciodata aici). */
    public int calls() {
        return calls.get();
    }

    /** Tinta exacta primita la ultimul apel. */
    public String lastTarget() {
        return lastTarget;
    }

    public void willReturn(String classpathXml) {
        resource = classpathXml;
    }

    public void willFail(Supplier<RuntimeException> f) {
        failure = f;
    }

    /** Scanarea asteapta pana la gate.countDown() (pentru testul "o singura scanare odata"). */
    public void blockUntil(CountDownLatch g) {
        gate = g;
    }

    @Override
    public NmapScanResult scan(String target, NetworkContext context, boolean confirm) {
        calls.incrementAndGet();
        lastTarget = target;
        GuardDecision decision = ScopeGuard.check(target, context, confirm);
        if (!decision.allowed()) {
            throw NmapScanException.denied(decision);
        }
        CountDownLatch g = gate;
        if (g != null) {
            try {
                g.await(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        if (failure != null) {
            throw failure.get();
        }
        try {
            Path dir = Files.createDirectories(Path.of("target", "live-scans"));
            Path out = Files.createTempFile(dir, "live-", ".xml");
            Files.write(out, new ClassPathResource(resource).getContentAsByteArray());
            return new NmapScanResult(decision.normalizedTarget(), out, discovery);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
