package ro.cyberquest.app.scan;

/** Exit code, combined output and timeout flag of one process invocation. */
public record ProcessResult(int exitCode, String output, boolean timedOut) {

    public ProcessResult {
        output = output == null ? "" : output;
    }

    public static ProcessResult ok(String output) {
        return new ProcessResult(0, output, false);
    }

    public static ProcessResult failed(int exitCode, String output) {
        return new ProcessResult(exitCode, output, false);
    }

    public static ProcessResult timedOut(String output) {
        return new ProcessResult(-1, output, true);
    }

    public boolean success() {
        return !timedOut && exitCode == 0;
    }
}
