package ro.cyberquest.agent;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AgentNetworkTest {
    private static final String ROUTES =
            "[{\"dst\":\"default\",\"gateway\":\"172.17.0.1\",\"dev\":\"docker0\",\"metric\":0},"
            + "{\"dst\":\"default\",\"gateway\":\"192.168.1.1\",\"dev\":\"wlp2s0\",\"metric\":600}]";
    private static final String ADDR =
            "[{\"ifname\":\"wlp2s0\",\"addr_info\":[{\"family\":\"inet\",\"local\":\"192.168.1.42\","
            + "\"prefixlen\":24,\"scope\":\"global\"}]}]";
    private static final String NMCLI = "yes:RSH-devspark\n";

    private static ProcessRunner runner() {
        return (command, timeout) -> {
            String joined = String.join(" ", command);
            if (joined.contains("--version")) return new ProcessRunner.Result(0, false, "Nmap version 7.94\n");
            if (joined.contains("ip -j route")) return new ProcessRunner.Result(0, false, ROUTES);
            if (joined.contains("ip -j addr")) return new ProcessRunner.Result(0, false, ADDR);
            if (joined.contains("nmcli")) return new ProcessRunner.Result(0, false, NMCLI);
            return new ProcessRunner.Result(1, false, "unexpected");
        };
    }

    @Test void detectsActiveInterfaceSubnetGatewayAndSsid() {
        var info = new AgentNetwork(runner()).detect();
        assertEquals("wlp2s0", info.interfaceName());
        assertEquals("192.168.1.42", info.localIp());
        assertEquals("192.168.1.0/24", info.subnet());
        assertEquals("192.168.1.1", info.gateway());
        assertEquals("RSH-devspark", info.ssid());
        assertTrue(info.hasSubnet());
    }

    @Test void supportsNon24PrivatePrefixes() throws Exception {
        assertEquals("172.20.10.0/28", AgentNetwork.cidr("172.20.10.12", 28));
        assertEquals("10.1.0.0/16", AgentNetwork.cidr("10.1.2.3", 16));
        assertEquals("192.168.0.0/24", AgentNetwork.cidr("192.168.0.7", 24));
    }

    @Test void ignoresVirtualInterfaces() {
        assertTrue(AgentNetwork.ignored("docker0"));
        assertTrue(AgentNetwork.ignored("br-498677d8d7a8"));
        assertTrue(AgentNetwork.ignored("veth12"));
        assertTrue(AgentNetwork.ignored("wg0"));
        assertFalse(AgentNetwork.ignored("wlp2s0"));
        assertFalse(AgentNetwork.ignored("eth0"));
    }

    @Test void failureReturnsEmptyInfo() {
        ProcessRunner failing = (command, timeout) -> new ProcessRunner.Result(1, false, "fail");
        var info = new AgentNetwork(failing).detect();
        assertNull(info.interfaceName());
        assertNull(info.subnet());
        assertFalse(info.hasSubnet());
    }
}
