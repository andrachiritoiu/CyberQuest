package ro.cyberquest.app.pairing;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;

/**
 * Pairing plus the single-computer scan control channel.
 *
 * <p>The browser enqueues one scan request. The paired agent learns about it on
 * its next outbound heartbeat, runs ScopeGuard + Nmap locally, imports the
 * resulting XML through the existing engine endpoint, and reports the scan id
 * back on a later heartbeat. The backend never connects to the agent.</p>
 */
@Service
public class LocalPairingService {
    private static final long PENDING_TIMEOUT_MS = 2 * 60 * 1000;
    private static final long RUNNING_TIMEOUT_MS = 10 * 60 * 1000;

    private final JdbcTemplate db;
    private final PairingSecrets secrets;
    private final Clock clock;

    public record NetworkView(String interfaceName, String localIp, String subnet, String gateway, String ssid) { }
    public record ScanView(String requestId, String status, String target, Boolean confirm,
                           Long scanId, String error, Long updatedAt) { }
    public record ScanJob(String requestId, String target, Boolean confirm) { }

    public record State(String status, String agentId, String agentName, String claimId, String expiresAt,
                        NetworkView network, ScanView scan) {
        /** Backwards-compatible constructor used by existing tests. */
        public State(String status, String agentId, String agentName, String claimId, String expiresAt) {
            this(status, agentId, agentName, claimId, expiresAt, null, null);
        }
    }

    public record Code(String code, String expiresAt) {
        @Override public String toString(){return "PairingCode[redacted]";}
    }
    public record Claim(String claimId, String expiresAt) { }
    public record Delivery(String status, String agentId, String credential) {
        @Override public String toString(){return "PairingDelivery[redacted]";}
    }

    /** Optional body of the agent heartbeat. */
    public record Heartbeat(NetworkView network, ScanResult result) { }

    /** Final outcome reported by the agent after it imports the scan. */
    public record ScanResult(String requestId, String status, Long scanId, String error) {
        @Override public String toString(){return "AgentScanResult[" + status + "]";}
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
    private Map<String,Object> scanRow() {
        var rows = db.queryForList("SELECT * FROM local_agent_scan WHERE id=1");
        return rows.isEmpty() ? Map.of() : rows.getFirst();
    }
    private String str(Map<String,Object> r, String key) { return (String) r.get(key); }
    private long number(Map<String,Object> r, String key) {
        return r.get(key) instanceof Number n ? n.longValue() : 0;
    }
    private Long longOrNull(Map<String,Object> r, String key) {
        return r.get(key) instanceof Number n ? n.longValue() : null;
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

    /** Heartbeat without a body (kept for existing callers/tests). */
    public synchronized State heartbeat(String credential) {
        return heartbeat(credential, null);
    }

    /**
     * Heartbeat from the paired agent. The body may carry the locally detected
     * network and the outcome of the previous request. The response carries the
     * current {@link ScanView}; when its status is RUNNING the agent must execute it.
     */
    public synchronized State heartbeat(String credential, Heartbeat body) {
        if (credential == null || credential.length()>100) throw invalid();
        expire();
        int updated=db.update("UPDATE local_agent_pairing SET phase='CONNECTED',last_seen=?,credential_cipher=NULL,ticket_hash=NULL WHERE id=1 AND phase IN ('CONFIRMED','CONNECTED') AND credential_hash=?",
                now(),secrets.hash(credential));
        if(updated!=1)throw error(HttpStatus.UNAUTHORIZED,"AGENT_REVOKED","Credențialul agentului este invalid sau revocat.","Agent credential is invalid or revoked.");
        if (body != null) {
            if (body.network() != null) storeNetwork(body.network());
            if (body.result() != null) storeResult(body.result());
        }
        claimPendingJob();
        return status();
    }

    /** Verifies the paired agent credential for result uploads (no state change). */
    public synchronized void verifyAgent(String credential) {
        if (credential == null || credential.length() > 100) throw denied();
        Integer ok = db.queryForObject("SELECT COUNT(*) FROM local_agent_pairing WHERE id=1 AND phase IN ('CONFIRMED','CONNECTED') AND credential_hash=?",
                Integer.class, secrets.hash(credential));
        if (ok == null || ok != 1) throw denied();
    }

    private ApiException denied() {
        return error(HttpStatus.UNAUTHORIZED,"AGENT_REVOKED","Credențialul agentului este invalid sau revocat.","Agent credential is invalid or revoked.");
    }

    /**
     * Browser request for one scan. The target may be omitted: the agent then
     * uses the subnet it detected locally. ScopeGuard still runs on the agent.
     */
    public synchronized ScanView requestScan(String target, Boolean confirm) {
        limit("agent-scan",10);
        State current = status();
        if (!"CONNECTED".equals(current.status()))
            throw error(HttpStatus.CONFLICT,"AGENT_NOT_CONNECTED","Conectează agentul local înainte de scanare.","Connect the local agent before scanning.");
        if (!Boolean.TRUE.equals(confirm))
            throw error(HttpStatus.BAD_REQUEST,"CONFIRM_REQUIRED","Confirmă explicit scanarea rețelei autorizate.","Explicitly confirm scanning the authorized network.");
        String clean = target == null ? null : target.trim();
        if (clean != null && clean.isEmpty()) clean = null;
        if (clean != null && !clean.matches("\\d{1,3}(\\.\\d{1,3}){3}(/\\d{1,2})?"))
            throw error(HttpStatus.BAD_REQUEST,"INVALID_TARGET","Ținta trebuie să fie o adresă IPv4 sau o rețea CIDR.","The target must be an IPv4 address or a CIDR network.");
        var scan = scanRow();
        String status = str(scan,"status");
        if ("PENDING".equals(status) || "RUNNING".equals(status))
            throw error(HttpStatus.CONFLICT,"SCAN_IN_PROGRESS","O scanare a agentului este deja în curs.","An agent scan is already in progress.");
        String requestId = UUID.randomUUID().toString();
        db.update("INSERT INTO local_agent_scan(id,request_id,target,confirm,status,scan_id,error,created_at,updated_at) VALUES(1,?,?,?,'PENDING',NULL,NULL,?,?) ON CONFLICT(id) DO UPDATE SET request_id=excluded.request_id,target=excluded.target,confirm=excluded.confirm,status='PENDING',scan_id=NULL,error=NULL,created_at=excluded.created_at,updated_at=excluded.updated_at",
                requestId, clean, 1, now(), now());
        return scanView();
    }

    public synchronized State status() {
        expire();
        markStale();
        var r=row();
        var network = networkView();
        var scan = scanView();
        if(r.isEmpty())return new State("NOT_CONNECTED",null,null,null,null,network,scan);
        String phase=str(r,"phase");
        if("CONNECTED".equals(phase) && now()-number(r,"last_seen")>15_000)phase="DISCONNECTED";
        return new State(phase,str(r,"agent_id"),str(r,"agent_name"),str(r,"claim_id"),
                r.get("expires_at")==null?null:Instant.ofEpochMilli(number(r,"expires_at")).toString(),
                network, scan);
    }

    public synchronized void disconnect() {
        db.update("UPDATE local_agent_pairing SET phase='NOT_CONNECTED',code_hash=NULL,ticket_hash=NULL,credential_hash=NULL,credential_cipher=NULL,agent_id=NULL,agent_name=NULL,claim_id=NULL,last_seen=NULL WHERE id=1");
        db.update("UPDATE local_agent_scan SET status='IDLE',request_id=NULL,target=NULL,confirm=0,scan_id=NULL,error=NULL,updated_at=? WHERE id=1", now());
    }

    // ---- scan-channel helpers -------------------------------------------------

    private void storeNetwork(NetworkView n) {
        String iface = clip(n.interfaceName(), 64);
        String ip = clip(n.localIp(), 45);
        String subnet = clip(n.subnet(), 49);
        String gateway = clip(n.gateway(), 45);
        String ssid = clip(n.ssid(), 64);
        db.update("INSERT INTO local_agent_scan(id,network_interface,network_ip,network_subnet,network_gateway,network_ssid,updated_at) VALUES(1,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET network_interface=excluded.network_interface,network_ip=excluded.network_ip,network_subnet=excluded.network_subnet,network_gateway=excluded.network_gateway,network_ssid=excluded.network_ssid,updated_at=excluded.updated_at",
                iface, ip, subnet, gateway, ssid, now());
    }

    private void storeResult(ScanResult result) {
        String requestId = clip(result.requestId(), 64);
        String status = result.status() == null ? "" : result.status().trim().toUpperCase(java.util.Locale.ROOT);
        if (!status.equals("DONE") && !status.equals("COMPLETED") && !status.equals("FAILED")) return;
        if ("COMPLETED".equals(status)) status = "DONE";
        Long scanId = result.scanId() != null && result.scanId() > 0 ? result.scanId() : null;
        String error = clip(result.error(), 500);
        if (status.equals("DONE") && scanId == null) status = "FAILED";
        if (status.equals("FAILED") && error == null) error = "The agent reported a failed scan.";
        db.update("UPDATE local_agent_scan SET status=?, scan_id=?, error=?, updated_at=? WHERE id=1 AND request_id=?",
                status, scanId, error, now(), requestId);
    }

    private void claimPendingJob() {
        var scan = scanRow();
        if ("PENDING".equals(str(scan,"status"))) {
            db.update("UPDATE local_agent_scan SET status='RUNNING', updated_at=? WHERE id=1 AND status='PENDING'", now());
        }
    }

    private void markStale() {
        var scan = scanRow();
        String status = str(scan,"status");
        long updated = number(scan,"updated_at");
        if ("PENDING".equals(status) && now()-updated > PENDING_TIMEOUT_MS) {
            db.update("UPDATE local_agent_scan SET status='FAILED', error=?, updated_at=? WHERE id=1 AND status='PENDING'",
                    "The agent did not pick up the scan request in time.", now());
        } else if ("RUNNING".equals(status) && now()-updated > RUNNING_TIMEOUT_MS) {
            db.update("UPDATE local_agent_scan SET status='FAILED', error=?, updated_at=? WHERE id=1 AND status='RUNNING'",
                    "The agent did not report a result in time.", now());
        }
    }

    private NetworkView networkView() {
        var s = scanRow();
        if (s.isEmpty()) return null;
        String iface = str(s,"network_interface");
        String ip = str(s,"network_ip");
        String subnet = str(s,"network_subnet");
        String gateway = str(s,"network_gateway");
        String ssid = str(s,"network_ssid");
        if (iface == null && ip == null && subnet == null && gateway == null && ssid == null) return null;
        return new NetworkView(iface, ip, subnet, gateway, ssid);
    }

    private ScanView scanView() {
        var s = scanRow();
        if (s.isEmpty()) return new ScanView(null, "IDLE", null, false, null, null, null);
        return new ScanView(str(s,"request_id"), str(s,"status"), str(s,"target"),
                number(s,"confirm") == 1, longOrNull(s,"scan_id"), str(s,"error"), longOrNull(s,"updated_at"));
    }

    private static String clip(String value, int max) {
        if (value == null) return null;
        String trimmed = value.trim();
        if (trimmed.isEmpty()) return null;
        return trimmed.length() <= max ? trimmed : trimmed.substring(0, max);
    }

    private ApiException invalid() { return error(HttpStatus.BAD_REQUEST,"INVALID_PAIRING","Codul sau cererea este invalidă, expirată ori deja folosită.","Pairing code or claim is invalid, expired or already used."); }
    private ApiException error(HttpStatus status,String code,String ro,String en){return new ApiException(status,code,ro,en);}
}
