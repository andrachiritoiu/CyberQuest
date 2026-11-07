package ro.cyberquest.app.scan;

import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Production process runner for Nmap: one argument-list ProcessBuilder
 * invocation, never a shell, with a caller-supplied timeout.
 */
@Component
public final class ProcessBuilderRunner implements ProcessRunner {

    @Override
    public ProcessResult run(List<String> command, Duration timeout) {
        if (timeout == null || timeout.isNegative() || timeout.isZero()) {
            return ProcessResult.failed(-1, "A positive timeout is required.");
        }

        Process process = null;
        try {
            process = new ProcessBuilder(command).redirectErrorStream(true).start();
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            Process running = process;

            Thread reader = new Thread(() -> {
                try (InputStream input = running.getInputStream()) {
                    input.transferTo(output);
                } catch (IOException ignored) {
                    // The process may be destroyed after a timeout.
                }
            }, "cyberquest-nmap-process");
            reader.setDaemon(true);
            reader.start();

            if (!process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                process.destroyForcibly();
                reader.join(500);
                return ProcessResult.timedOut(output.toString(StandardCharsets.UTF_8));
            }

            reader.join(500);
            return new ProcessResult(
                    process.exitValue(),
                    output.toString(StandardCharsets.UTF_8),
                    false);
        } catch (IOException | SecurityException e) {
            if (process != null) {
                process.destroyForcibly();
            }
            return ProcessResult.failed(-1,
                    e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            if (process != null) {
                process.destroyForcibly();
            }
            return ProcessResult.failed(-1, "Interrupted while waiting for the scan process.");
        }
    }
}
