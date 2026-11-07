package ro.cyberquest.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.*;
import java.nio.file.attribute.*;
import java.util.*;

public class AgentCredentialStore {
    public record Credential(String agentId,String credential,String backendUrl) {
        @Override public String toString(){return "AgentCredential[redacted]";}
    }
    private final Path file;
    public AgentCredentialStore(Path file){this.file=file.toAbsolutePath();}
    public static AgentCredentialStore configured(){
        String configured=System.getenv("CYBERQUEST_AGENT_CREDENTIAL_FILE");
        return new AgentCredentialStore(configured==null?Path.of(System.getProperty("user.home"),".cyberquest","paired-agent.json"):Path.of(configured));
    }
    public Credential load() throws Exception {
        if(!Files.exists(file))return null;
        if(Files.isSymbolicLink(file))throw new IllegalStateException("Credential file must not be a symbolic link.");
        restrict(file);
        return new ObjectMapper().readValue(Files.readAllBytes(file),Credential.class);
    }
    public void save(Credential credential) throws Exception {
        Files.createDirectories(file.getParent());
        if(Files.isSymbolicLink(file))throw new IllegalStateException("Credential file must not be a symbolic link.");
        Path temp=Files.createTempFile(file.getParent(),"paired-",".tmp");
        try {
            restrict(temp);
            Files.write(temp,new ObjectMapper().writeValueAsBytes(credential));
            try {Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}
            catch(AtomicMoveNotSupportedException e){Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING);}
        } finally {Files.deleteIfExists(temp);}
    }
    private static void restrict(Path path) throws Exception {
        var acl=Files.getFileAttributeView(path,AclFileAttributeView.class,LinkOption.NOFOLLOW_LINKS);
        if(acl!=null){
            acl.setAcl(List.of(AclEntry.newBuilder().setType(AclEntryType.ALLOW).setPrincipal(Files.getOwner(path))
                    .setPermissions(EnumSet.allOf(AclEntryPermission.class)).build()));
        } else Files.setPosixFilePermissions(path,PosixFilePermissions.fromString("rw-------"));
    }
}
