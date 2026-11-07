package ro.cyberquest.app.pairing;

import java.nio.file.*;
import java.nio.file.attribute.*;
import java.security.SecureRandom;
import java.util.*;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class PairingSecrets {
    private final byte[] key;
    private final SecureRandom random = new SecureRandom();

    public PairingSecrets(@Value("${cyberquest.pairing.key-file:data/pairing.key}") String file) throws Exception {
        Path path = Path.of(file).toAbsolutePath();
        Files.createDirectories(path.getParent());
        if (Files.isSymbolicLink(path)) throw new IllegalStateException("Pairing key cannot be a symbolic link.");
        if (!Files.exists(path)) {
            try {
                Files.createFile(path);
                restrict(path);
                byte[] generated = new byte[32];
                random.nextBytes(generated);
                Files.write(path, generated, StandardOpenOption.WRITE);
            } catch (FileAlreadyExistsException ignored) { }
        }
        restrict(path);
        key = Files.readAllBytes(path);
        if (key.length != 32) throw new IllegalStateException("Invalid pairing key file.");
    }

    public static void restrict(Path path) throws Exception {
        var acl = Files.getFileAttributeView(path, AclFileAttributeView.class, LinkOption.NOFOLLOW_LINKS);
        if (acl != null) {
            var owner = Files.getOwner(path, LinkOption.NOFOLLOW_LINKS);
            acl.setAcl(List.of(AclEntry.newBuilder().setType(AclEntryType.ALLOW).setPrincipal(owner)
                    .setPermissions(EnumSet.allOf(AclEntryPermission.class)).build()));
        } else {
            Files.setPosixFilePermissions(path, PosixFilePermissions.fromString("rw-------"));
        }
    }

    public String token() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String code() { return String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000)); }

    public String hash(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return Base64.getEncoder().encodeToString(mac.doFinal(value.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException("Cannot hash pairing secret.", e); }
    }

    public String encrypt(String value) {
        try {
            byte[] iv = new byte[12];
            random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, iv));
            byte[] body = cipher.doFinal(value.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            byte[] result = new byte[iv.length + body.length];
            System.arraycopy(iv, 0, result, 0, iv.length);
            System.arraycopy(body, 0, result, iv.length, body.length);
            return Base64.getEncoder().encodeToString(result);
        } catch (Exception e) { throw new IllegalStateException("Cannot protect agent credential.", e); }
    }

    public String decrypt(String value) {
        try {
            byte[] bytes = Base64.getDecoder().decode(value);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, bytes, 0, 12));
            return new String(cipher.doFinal(bytes, 12, bytes.length - 12), java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception e) { throw new IllegalStateException("Cannot read agent credential.", e); }
    }
}
