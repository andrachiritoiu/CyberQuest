package ro.cyberquest.agent;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(
        name="agent.pairing-heartbeat-enabled", havingValue="true", matchIfMissing=true)
public class PairedAgentHeartbeat {
    private AgentPairingClient client;
    private String backend;
    @Scheduled(fixedDelay=3000)
    public void heartbeat(){
        try {
            var stored=AgentCredentialStore.configured().load();
            if(stored!=null){
                if(client==null || !stored.backendUrl().equals(backend)){
                    client=new AgentPairingClient(stored.backendUrl());
                    backend=stored.backendUrl();
                }
                client.heartbeat(stored);
            }
        } catch(Exception ignored){
            // Never log credentials; browser detects stale heartbeat and displays disconnected.
        }
    }
}
