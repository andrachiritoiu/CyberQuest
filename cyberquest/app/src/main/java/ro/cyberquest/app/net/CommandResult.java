package ro.cyberquest.app.net;

/** Exit code and combined stdout/stderr of one external command. */
record CommandResult(int exitCode, String stdout) {

    static CommandResult ok(String stdout) {
        return new CommandResult(0, stdout == null ? "" : stdout);
    }

    static CommandResult failed() {
        return new CommandResult(-1, "");
    }

    boolean success() {
        return exitCode == 0;
    }
}
