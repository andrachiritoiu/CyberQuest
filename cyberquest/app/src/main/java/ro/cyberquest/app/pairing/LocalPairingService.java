package ro.cyberquest.app.pairing;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;

@Service
public class LocalPairingService {
    private final JdbcTemplate db;
    private final PairingSecrets secrets;
    private final Clock clock;
    public record State(String status, String agentId, String agentName, String claimId, String expiresAt) { }
    public record Code(String code, String expiresAt) {
        @Override public String toString(){return "PairingCode[redacted]";}
    }
    public record Claim(String claimId, String expiresAt) { }
    public record Delivery(String status, String agentId, String credential) {
        @Override public String toString(){return "PairingDelivery[redacted]";}
    }

    @org.springframework.beans.factory.annotation.Autowired
    public LocalPairingService(JdbcTemplate db, PairingSecrets secrets) {
        this(db, secrets, Clock.systemUTC());
    }
    LocalPairingService(JdbcTemplate db, PairingSecrets secrets, Clock clock) {
        this.db = db; this.secrets = secrets; this.clock = clock;
    }
    private long now() { return clock.millis(); }
    private Map<String,Object> row() {
        var rows = db.queryForList("SELECT * FROM local_agent_pairing WHERE id=1");
        return rows.isEmpty() ? Map.of() : rows.getFirst();
    }
    private String str(Map<String,Object> r, String key) { return (String) r.get(key); }
    private long number(Map<String,Object> r, String key) {
        return r.get(key) instanceof Number n ? n.longValue() : 0;
    }
    private void expire() {
        db.update("UPDATE local_agent_pairing SET phase='EXPIRED',code_hash=NULL,ticket_hash=NULL,credential_hash=NULL,credential_cipher=NULL WHERE id=1 AND phase IN ('WAITING','CLAIMED','CONFIRMED') AND expires_at<=?", now());
    }
    private void limit(String bucket, int maximum) {
        db.update("INSERT INTO local_agent_rate(bucket,window_start,attempts) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END",
                bucket, now(), now()-60_000, now()-60_000);
        int attempts = db.queryForObject("SELECT attempts FROM local_agent_rate WHERE bucket=?", Integer.class, bucket);
        if (attempts > maximum) throw error(HttpStatus.TOO_MANY_REQUESTS, "PAIRING_RATE_LIMIT", "Prea multe încercări. Așteaptă un minut.", "Too many attempts. Wait one minute.");
    }
    public synchronized Code generate() {
        limit("generate",5);
        expire();
        var r = row();
        if ("CONNECTED".equals(str(r,"phase"))) throw error(HttpStatus.CONFLICT,"AGENT_ALREADY_PAIRED","Deconectează mai întâi agentul.","Disconnect the paired agent first.");
        String code = secrets.code();
        long expiry = now()+300_000;
        db.update("INSERT INTO local_agent_pairing(id,phase,code_hash,expires_at) VALUES(1,'WAITING',?,?) ON CONFLICT(id) DO UPDATE SET phase='WAITING',code_hash=excluded.code_hash,expires_at=excluded.expires_at,claim_id=NULL,ticket_hash=NULL,agent_id=NULL,agent_name=NULL,credential_hash=NULL,credential_cipher=NULL,last_seen=NULL",
                secrets.hash(code), expiry);
        return new Code(code.substring(0,3)+"-"+code.substring(3), Instant.ofEpochMilli(expiry).toString());
    }
    public synchronized Claim claim(String code, String name, String ticket) {
        limit("claim",5);
        expire();
        if (code == null || !code.matches("[0-9]{3}-?[0-9]{3}") || name == null || name.isBlank()
                || !name.matches("[\\p{L}\\p{N} ._-]{1,60}") || ticket == null || !ticket.matches("[A-Za-z0-9_-]{43}"))
            throw invalid();
        String claimId = UUID.randomUUID().toString();
        int updated = db.update("UPDATE local_agent_pairing SET phase='CLAIMED',code_hash=NULL,claim_id=?,ticket_hash=?,agent_id=?,agent_name=? WHERE id=1 AND phase='WAITING' AND code_hash=? AND expires_at>?",
                claimId,secrets.hash(ticket),UUID.randomUUID().toString(),name,secrets.hash(code.replace("-","")),now());
        if (updated != 1) throw invalid();
        return new Claim(claimId, Instant.ofEpochMilli(number(row(),"expires_at")).toString());
    }
    public synchronized State confirm(String claimId) {
        expire();
        if (claimId == null) throw invalid();
        String token = secrets.token();
        int updated = db.update("UPDATE local_agent_pairing SET phase='CONFIRMED',credential_hash=?,credential_cipher=? WHERE id=1 AND phase='CLAIMED' AND claim_id=? AND expires_at>?",
                secrets.hash(token),secrets.encrypt(token),claimId,now());
        if (updated != 1) throw invalid();
        return status();
    }
    public synchronized Delivery poll(String claimId, String ticket) {
        limit("poll",120);
        expire();
        if (claimId == null || ticket == null || ticket.length()>100) throw invalid();
        var rows = db.queryForList("SELECT * FROM local_agent_pairing WHERE id=1 AND claim_id=? AND ticket_hash=?",claimId,secrets.hash(ticket));
        if (rows.isEmpty()) throw invalid();
        var r=rows.getFirst();
        String phase=str(r,"phase");
        return new Delivery(phase,str(r,"agent_id"),
                "CONFIRMED".equals(phase) ? secrets.decrypt(str(r,"credential_cipher")) : null);
    }
    public synchronized State heartbeat(String credential) {
        if (credential == null || credential.length()>100) throw invalid();
        expire();
        int updated=db.update("UPDATE local_agent_pairing SET phase='CONNECTED',last_seen=?,credential_cipher=NULL,ticket_hash=NULL WHERE id=1 AND phase IN ('CONFIRMED','CONNECTED') AND credential_hash=?",
                now(),secrets.hash(credential));
        if(updated!=1)throw error(HttpStatus.UNAUTHORIZED,"AGENT_REVOKED","Credențialul agentului este invalid sau revocat.","Agent credential is invalid or revoked.");
        return status();
    }
    public synchronized State status() {
        expire();
        var r=row();
        if(r.isEmpty())return new State("NOT_CONNECTED",null,null,null,null);
        String phase=str(r,"phase");
        if("CONNECTED".equals(phase) && now()-number(r,"last_seen")>15_000)phase="DISCONNECTED";
        return new State(phase,str(r,"agent_id"),str(r,"agent_name"),str(r,"claim_id"),
                r.get("expires_at")==null?null:Instant.ofEpochMilli(number(r,"expires_at")).toString());
    }
    public synchronized void disconnect() {
        db.update("UPDATE local_agent_pairing SET phase='NOT_CONNECTED',code_hash=NULL,ticket_hash=NULL,credential_hash=NULL,credential_cipher=NULL,agent_id=NULL,agent_name=NULL,claim_id=NULL,last_seen=NULL WHERE id=1");
    }
    private ApiException invalid() { return error(HttpStatus.BAD_REQUEST,"INVALID_PAIRING","Codul sau cererea este invalidă, expirată ori deja folosită.","Pairing code or claim is invalid, expired or already used."); }
    private ApiException error(HttpStatus status,String code,String ro,String en){return new ApiException(status,code,ro,en);}
}
