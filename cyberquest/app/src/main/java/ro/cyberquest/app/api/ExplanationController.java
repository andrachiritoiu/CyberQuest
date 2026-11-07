package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.content.ExplanationService;
import ro.cyberquest.app.content.ExplanationService.Explanation;

import java.util.regex.Pattern;

/** GET /api/findings/{code}/explanation?lang=ro|en */
@RestController
public class ExplanationController {

    private static final Pattern CODE = Pattern.compile("^[A-Z][A-Z0-9_]{0,39}$");

    private final ExplanationService explanations;

    public ExplanationController(ExplanationService explanations) {
        this.explanations = explanations;
    }

    @GetMapping("/api/findings/{code}/explanation")
    public Explanation get(@PathVariable String code, @RequestParam(name = "lang", defaultValue = "ro") String lang) {
        if (!CODE.matcher(code).matches()) {
            throw ApiException.badRequest("INVALID_CODE",
                    "Codul de finding nu este valid.",
                    "The finding code is not valid.");
        }
        return explanations.get(code, lang);
    }
}
