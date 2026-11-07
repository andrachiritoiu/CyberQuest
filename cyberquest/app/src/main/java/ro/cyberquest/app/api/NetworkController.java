package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.net.NetworkAdapter;
import ro.cyberquest.app.net.NetworkInfo;

@RestController
public class NetworkController {

    private final NetworkAdapter network;

    public NetworkController(NetworkAdapter network) {
        this.network = network;
    }

    @GetMapping("/api/network/info")
    public NetworkInfo info() {
        return network.detect();
    }
}
