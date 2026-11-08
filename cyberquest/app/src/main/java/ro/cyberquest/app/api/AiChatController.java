package ro.cyberquest.app.api;

import jakarta.servlet.http.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import ro.cyberquest.app.ai.*;

@RestController
public class AiChatController {
    private final AiTutorService service;
    private final ChallengeCatalog catalog;
    public AiChatController(AiTutorService service,ChallengeCatalog catalog){this.service=service;this.catalog=catalog;}
    @PostMapping("/api/ai/chat")
    public AiTutorService.Reply chat(@RequestBody AiChatRequest request,HttpServletRequest http,HttpServletResponse response){
        response.setHeader("Cache-Control","no-store");
        return service.chat(http.getSession(),request);
    }
    @PostMapping("/api/ai/clear")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@RequestBody AiChatRequest request,HttpServletRequest http,HttpServletResponse response){
        response.setHeader("Cache-Control","no-store");service.clear(http.getSession(),request);
    }
    @PostMapping("/api/practice/{kind}/{id}/attempt")
    public Object attempt(@PathVariable String kind,@PathVariable String id,@RequestBody ChallengeCatalog.Attempt attempt,HttpServletRequest http,HttpServletResponse response){
        response.setHeader("Cache-Control","no-store");
        var result=catalog.evaluate(kind,id,attempt.optionId());
        http.getSession().setAttribute("ai.attempt."+kind+":"+id,Boolean.TRUE);
        return result;
    }
}
