package ro.cyberquest.app.ask;

import com.fasterxml.jackson.annotation.JsonAlias;

public record AskRequest(@JsonAlias("scanId") Long scanId, String question, String language,
                         @JsonAlias("deviceId") String deviceId) { }
