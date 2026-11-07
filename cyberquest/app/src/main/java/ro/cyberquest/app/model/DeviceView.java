package ro.cyberquest.app.model;

import java.util.List;

/** Un dispozitiv. MAC-ul este mereu mascat (AA:BB:CC:xx:xx:xx); hostname/vendor sunt text nesigur. */
public record DeviceView(String ip, String macMasked, String vendor, String hostname, String type,
                         List<PortView> ports) {

    public DeviceView {
        ports = ports == null ? List.of() : List.copyOf(ports);
    }
}
