package ro.cyberquest.agent;

import java.net.URI;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Outbound control loop. Heartbeats carry the detected network and the result
 * of the previous scan; the response may carry a scan job. The agent never
 * listens for backend connections, so it works with a remote backend too.
 */
public final class HeartbeatLoop implements Runnable {
    private static final long DETECT_EVERY_MS = 15_000;

    private final AgentCredentialStore.Credential credential;
    private final AgentPairingClient client;
    private final AgentNetwork network;
    private final AgentScanService scans;
    private final Set<String> started = ConcurrentHashMap.newKeySet();
    private final AtomicReference<AgentScanService.Outcome> pending = new AtomicReference<>();
    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
        Thread thread = new Thread(r, "agent-scan");
        thread.setDaemon(true);
        return thread;
    });

    private volatile AgentNetwork.Info info;
    private long detectedAt;

    public HeartbeatLoop(AgentCredentialStore.Credential credential, AgentPairingClient client,
                         AgentNetwork network, AgentScanService scans) {
        this.credential = credential;
        this.client = client;
        this.network = network;
        this.scans = scans;
    }

    @Override
    public void run() {
        try {
            while (!Thread.currentThread().isInterrupted()) {
                try {
                    long now = System.currentTimeMillis();
                    if (info == null || now - detectedAt > DETECT_EVERY_MS) {
                        info = network.detect();
                        detectedAt = now;
                    }
                    AgentScanService.Outcome outcome = pending.get();
                    var state = client.heartbeat(credential, info, outcome);
                    if (outcome != null) pending.compareAndSet(outcome, null);

                    var job = state.scan();
                    if (job != null && "RUNNING".equals(job.status()) && job.requestId() != null
                            && started.add(job.requestId())) {
                        AgentNetwork.Info snapshot = info;
                        worker.submit(() -> pending.set(scans.run(
                                new AgentScanService.Job(job.requestId(), job.target(), job.confirm()),
                                snapshot, URI.create(credential.backendUrl()), credential.credential())));
                    }
                } catch (Exception ignored) {
                    // Keep the process alive; the browser marks stale heartbeats disconnected.
                    // Never log pairing credentials or response bodies.
                }
                Thread.sleep(3000);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            worker.shutdownNow();
        }
    }
}
