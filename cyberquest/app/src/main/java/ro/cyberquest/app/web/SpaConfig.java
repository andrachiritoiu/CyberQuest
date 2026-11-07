package ro.cyberquest.app.web;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;

import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;

/**
 * Serveste frontend-ul construit (npm run build, copiat in classpath:/static/ de run.sh, A13).
 * Orice cale care nu e un fisier si nu incepe cu api/ primeste index.html, ca rutarea React sa mearga.
 * Fara index.html (frontend neconstruit) raspunsul este 404.
 */
@Configuration
public class SpaConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String path, Resource location) throws IOException {
                        if (path.startsWith("api/") || path.equals("api")) {
                            return null;
                        }
                        // super pastreaza verificarile Spring impotriva path traversal
                        Resource requested = super.getResource(path, location);
                        if (requested != null) {
                            return requested;
                        }
                        Resource index = new ClassPathResource("/static/index.html");
                        return index.exists() ? index : null;
                    }
                });
    }
}
