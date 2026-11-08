package ro.cyberquest.app.pairing;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Additional strict boundary for local-only pairing; extra-origins cannot relax it. */
@Component
@Order(-2147483647)
public class LocalPairingGuard extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain c)
            throws IOException,ServletException {
        if(r.getRequestURI().startsWith("/api/local-agent/")){
            if(!java.util.Set.of("127.0.0.1","0:0:0:0:0:0:0:1","::1").contains(r.getRemoteAddr())){
                s.sendError(403);return;
            }
            String origin=r.getHeader("Origin");
            if(origin!=null){
                String authority=r.getHeader("Host");
                if(authority==null || !origin.equals("http://"+authority)){s.sendError(403);return;}
            }
            s.setHeader("Cache-Control","no-store");
            s.setHeader("X-Content-Type-Options","nosniff");
        }
        c.doFilter(r,s);
    }
}
