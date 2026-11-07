package ro.cyberquest.app.net;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Production command runner: one argument-list ProcessBuilder invocation, no shell,
 * with a short timeout. Missing executables, non-zero exits and timeouts are
 * reported as failed results rather than exceptions.
 */
final class ProcessCommandRunner implements CommandRunner {

    private static final Duration DEFAULT_TIMEOUT = Duration.ofSeconds(3);

    private final Duration timeout;

    ProcessCommandRunner() {
        this(DEFAULT_TIMEOUT);
    }

    /** PowerShell porneste in ~2-3 s pe Windows, deci adaptorul Windows foloseste un timeout mai mare. */
    ProcessCommandRunner(Duration timeout) {
        this.timeout = timeout;
    }

    @Override
    public CommandResult run(List<String> command) {
        Process process = null;
        try {
            process = new ProcessBuilder(command).redirectErrorStream(true).start();
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            Process running = process;

            Thread reader = new Thread(() -> {
                try (InputStream input = running.getInputStream()) {
                    input.transferTo(output);
                } catch (IOException ignored) {
                    // The process can be destroyed after a timeout.
                }
            }, "cyberquest-network-command");
            reader.setDaemon(true);
            reader.start();

            if (!process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                process.destroyForcibly();
                reader.join(500);
                return CommandResult.failed();
            }

            reader.join(500);
            return new CommandResult(process.exitValue(), output.toString(StandardCharsets.UTF_8));
        } catch (IOException | SecurityException e) {
            if (process != null) {
                process.destroyForcibly();
            }
            return CommandResult.failed();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            if (process != null) {
                process.destroyForcibly();
            }
            return CommandResult.failed();
        }
    }
}
