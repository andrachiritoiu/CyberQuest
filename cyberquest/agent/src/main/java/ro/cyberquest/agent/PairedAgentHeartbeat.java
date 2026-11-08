package ro.cyberquest.agent;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Starts one outbound heartbeat/scan loop when a paired credential exists.
 * The loop itself sends every 3 seconds and executes jobs requested in the UI.
 */
@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(
        name="agent.pairing-heartbeat-enabled", havingValue="true", matchIfMissing=true)
public class PairedAgentHeartbeat {
    private final ProcessRunner runner;
    private Thread thread;
    private String backend;

    public PairedAgentHeartbeat(ProcessRunner runner) {
        this.runner = runner;
    }

    @Scheduled(fixedDelay=3000)
    public void heartbeat(){
        try {
            var stored=AgentCredentialStore.configured().load();
            if(stored==null) return;
            if(thread==null || !stored.backendUrl().equals(backend)){
                if(thread!=null) thread.interrupt();
                var loop=new HeartbeatLoop(stored, new AgentPairingClient(stored.backendUrl()),
                        AgentRuntime.network(runner), AgentRuntime.scanService(runner));
                thread=new Thread(loop,"agent-heartbeat");
                thread.setDaemon(true);
                thread.start();
                backend=stored.backendUrl();
            }
        } catch(Exception ignored){
            // Never log credentials; browser detects stale heartbeat and displays disconnected.
        }
    }
}
