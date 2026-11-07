package ro.cyberquest.agent;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

public interface ProcessRunner {
    record Result(Integer exitCode, boolean timedOut, String diagnostics) { }
    Result run(List<String> command, Duration timeout) throws IOException, InterruptedException;
}
