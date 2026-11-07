package ro.cyberquest.app.history;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * DataSource-ul standard Spring (Hikari), plus crearea directorului fisierului SQLite:
 * sqlite-jdbc nu creeaza singur ./data/ si ar esua la prima pornire pe un clone proaspat.
 */
@Configuration
public class DatabaseConfig {

    private static final String PREFIX = "jdbc:sqlite:";

    @Bean
    @ConfigurationProperties("spring.datasource.hikari")
    public HikariDataSource dataSource(DataSourceProperties props) {
        ensureParentDirectory(props.getUrl());
        return props.initializeDataSourceBuilder().type(HikariDataSource.class).build();
    }

    static void ensureParentDirectory(String url) {
        if (url == null || !url.startsWith(PREFIX)) {
            return;
        }
        String path = url.substring(PREFIX.length());
        int q = path.indexOf('?');
        if (q >= 0) {
            path = path.substring(0, q);
        }
        if (path.isEmpty() || path.startsWith(":memory:") || path.startsWith("file:")) {
            return;
        }
        Path parent = Path.of(path).toAbsolutePath().getParent();
        if (parent == null) {
            return;
        }
        try {
            Files.createDirectories(parent);
        } catch (IOException e) {
            throw new UncheckedIOException("Nu pot crea directorul bazei de date: " + parent, e);
        }
    }
}
