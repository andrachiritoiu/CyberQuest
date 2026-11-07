package ro.cyberquest.app.net;

import java.util.List;

/**
 * Runs one external command as an argument list and returns its combined output.
 *
 * <p>Implementations must never pass the command through a shell. The production
 * runner applies a timeout and returns a failed result instead of throwing.
 */
@FunctionalInterface
interface CommandRunner {

    CommandResult run(List<String> command);
}
