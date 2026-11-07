package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.net.TeamHotspot;
import ro.cyberquest.app.net.TeamHotspot.NetworkStatus;

@RestController
public class NetworkController {

    private final TeamHotspot team;

    public NetworkController(TeamHotspot team) {
        this.team = team;
    }

    @GetMapping("/api/network/info")
    public NetworkStatus info() {
        return team.currentStatus();
    }
}
