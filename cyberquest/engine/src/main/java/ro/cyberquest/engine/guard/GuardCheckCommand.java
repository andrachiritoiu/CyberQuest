package ro.cyberquest.engine.guard;

import java.io.PrintStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Subcomanda CLI {@code guard-check}, offline (nu citeste reteaua: contextul vine din argumente).
 *
 * <pre>
 * guard-check &lt;tinta&gt; --subnet 192.168.1.0/24 --ssid RSH-devspark [--team devspark] [--allow 192.168.1.0/24]... [--confirm]
 * </pre>
 *
 * Coduri de iesire: 0 = permis, 2 = refuzat, 1 = utilizare gresita.
 * TODO(confirm cu B): B leaga aceasta clasa in CLI-ul principal ({@code run(args, out)}).
 */
public final class GuardCheckCommand {

    public static final int EXIT_ALLOWED = 0;
    public static final int EXIT_USAGE = 1;
    public static final int EXIT_DENIED = 2;

    private GuardCheckCommand() {
    }

    public static void main(String[] args) {
        System.exit(run(args, System.out));
    }

    public static int run(String[] args, PrintStream out) {
        String target = null;
        String subnet = null;
        String ssid = null;
        String team = ScopeGuard.DEFAULT_TEAM_NAME;
        boolean confirm = false;
        List<String> allow = new ArrayList<>();

        for (int i = 0; i < args.length; i++) {
            String a = args[i];
            switch (a) {
                case "--subnet" -> {
                    if (++i >= args.length) return usage(out);
                    subnet = args[i];
                }
                case "--ssid" -> {
                    if (++i >= args.length) return usage(out);
                    ssid = args[i];
                }
                case "--team" -> {
                    if (++i >= args.length) return usage(out);
                    team = args[i];
                }
                case "--allow" -> {
                    if (++i >= args.length) return usage(out);
                    allow.add(args[i]);
                }
                case "--confirm" -> confirm = true;
                default -> {
                    if (a.startsWith("--") || target != null) return usage(out);
                    target = a;
                }
            }
        }
        if (target == null) {
            return usage(out);
        }

        GuardDecision d = ScopeGuard.check(target, new NetworkContext(subnet, ssid, allow, team), confirm);
        out.println((d.allowed() ? "ALLOWED " : "DENIED ") + d.code());
        out.println("RO: " + d.messageRo());
        out.println("EN: " + d.messageEn());
        return d.allowed() ? EXIT_ALLOWED : EXIT_DENIED;
    }

    private static int usage(PrintStream out) {
        out.println("Usage: guard-check <target> --subnet <cidr> --ssid <name> [--team <name>] [--allow <cidr>]... [--confirm]");
        return EXIT_USAGE;
    }
}
