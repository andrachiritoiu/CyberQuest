package ro.cyberquest.app.scan;

import java.time.Duration;
import java.util.List;

/**
 * Executes one external command as an argument list, never through a shell,
 * with a caller-supplied timeout.
 */
@FunctionalInterface
public interface ProcessRunner {

    ProcessResult run(List<String> command, Duration timeout);
}
