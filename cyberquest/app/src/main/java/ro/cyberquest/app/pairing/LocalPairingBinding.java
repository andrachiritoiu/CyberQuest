package ro.cyberquest.app.pairing;

import java.net.InetAddress;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.servlet.server.ConfigurableServletWebServerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class LocalPairingBinding {
    @Bean WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> localPairingLoopback(){
        return factory -> {
            try {factory.setAddress(InetAddress.getByName("127.0.0.1"));}
            catch(Exception e){throw new IllegalStateException(e);}
        };
    }
}
