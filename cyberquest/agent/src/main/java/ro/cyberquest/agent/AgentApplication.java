package ro.cyberquest.agent;

import java.net.InetAddress;
import java.net.UnknownHostException;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.servlet.server.ConfigurableServletWebServerFactory;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class AgentApplication {
    public static void main(String[] args) {
        SpringApplication.run(AgentApplication.class, args);
    }

    // Do not permit environment overrides to expose the agent to the LAN.
    @Bean
    WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> loopbackOnly() {
        return factory -> {
            try {
                factory.setAddress(InetAddress.getByName("127.0.0.1"));
                factory.setPort(8765);
            } catch (UnknownHostException e) {
                throw new IllegalStateException(e);
            }
        };
    }
}
