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

    public void reset() {
        resource = "xml/lab-small.xml";
        failure = null;
        gate = null;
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
            return new NmapScanResult(decision.normalizedTarget(), out);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
