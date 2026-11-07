package ro.cyberquest.agent;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;

@Component
public class SystemProcessRunner implements ProcessRunner {
    private static final int MAX_DIAGNOSTIC_BYTES = 65536;

    @Override
    public Result run(List<String> command, Duration timeout) throws IOException, InterruptedException {
        Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
        try (var reader = Executors.newVirtualThreadPerTaskExecutor()) {
            process.getOutputStream().close();
            var output = reader.submit(() -> {
                try (var stream = process.getInputStream()) {
                    byte[] kept = stream.readNBytes(MAX_DIAGNOSTIC_BYTES);
                    byte[] buffer = new byte[4096];
                    boolean truncated = false;
                    while (stream.read(buffer) != -1) {
                        truncated = true; // Drain the pipe even when the retained output is full.
                    }
                    return new String(kept, StandardCharsets.UTF_8)
                            + (truncated ? "\n[diagnostics truncated]" : "");
                }
            });
            try {
                boolean finished = process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS);
                if (!finished) {
                    stop(process);
                }
                String diagnostics;
                try {
                    diagnostics = output.get(2, TimeUnit.SECONDS);
                } catch (ExecutionException | java.util.concurrent.TimeoutException e) {
                    diagnostics = "[diagnostic stream unavailable]";
                }
                return new Result(finished ? process.exitValue() : null, !finished, diagnostics);
            } finally {
                stop(process);
                process.getInputStream().close();
                output.cancel(true);
            }
        }
    }

    private static void stop(Process process) {
        process.descendants().forEach(child -> child.destroyForcibly());
        if (process.isAlive()) {
            process.destroyForcibly();
        }
    }
}
