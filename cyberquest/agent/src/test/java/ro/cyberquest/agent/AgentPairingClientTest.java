package ro.cyberquest.agent;

import java.nio.file.*;
import java.nio.file.attribute.*;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class AgentPairingClientTest {
    @TempDir Path temporary;

    @Test void refusesPublicOrUnexpectedBackendOrigins(){
        for(String url:List.of("http://example.invalid","https://localhost","http://localhost/unexpected",
                "http://user:password@localhost","http://127.0.0.1?redirect=elsewhere","http:/missing-host")){
            assertThrows(IllegalArgumentException.class,()->new AgentPairingClient(url));
        }
        assertDoesNotThrow(()->new AgentPairingClient("http://127.0.0.1:8080"));
    }

    @Test void invalidCodeIsRejectedBeforeAnyNetworkRequest(){
        var client=new AgentPairingClient("http://127.0.0.1:1");
        for(String code:List.of("","12345","1234567","123-xyz","123456 extra")){
            assertThrows(IllegalArgumentException.class,()->client.pair(code,"Test",
                    new AgentCredentialStore(temporary.resolve("unused.json")),Duration.ofMillis(1)));
        }
        assertFalse(Files.exists(temporary.resolve("unused.json")));
    }

    @Test void credentialsPersistAcrossStoreInstancesWithOwnerOnlyPermissions() throws Exception {
        Path file=temporary.resolve("credential.json");
        var source=new AgentCredentialStore.Credential("test-agent","test-only-secret-".repeat(3),"http://127.0.0.1:8080");
        new AgentCredentialStore(file).save(source);
        var restored=new AgentCredentialStore(file).load();
        assertEquals(source,restored);
        assertFalse(restored.toString().contains(source.credential()));
        var acl=Files.getFileAttributeView(file,AclFileAttributeView.class);
        if(acl!=null){
            var entries=acl.getAcl();
            assertEquals(1,entries.size());
            assertEquals(Files.getOwner(file),entries.getFirst().principal());
        }else{
            assertEquals(PosixFilePermissions.fromString("rw-------"),Files.getPosixFilePermissions(file));
        }
    }
}
