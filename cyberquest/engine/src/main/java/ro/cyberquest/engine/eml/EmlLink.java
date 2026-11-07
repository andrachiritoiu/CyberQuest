package ro.cyberquest.engine.eml;

/**
 * Un link gasit in mesaj. Nu contine URL-ul complet; domeniile sunt "defanged" ({@code example[.]com}).
 *
 * @param displayDomain        domeniul din textul afisat al linkului (defanged) sau null daca textul nu e un domeniu
 *                             (ex. "Click aici") sau linkul vine din text simplu
 * @param targetDomainDefanged domeniul (sau IP-ul) catre care duce linkul, defanged
 * @param https                schema este https
 * @param mismatch             textul afisat arata alt domeniu decat destinatia
 * @param ipAddress            destinatia este o adresa IP, nu un nume
 * @param shortener            destinatia este un serviciu de scurtare cunoscut
 */
public record EmlLink(String displayDomain, String targetDomainDefanged, boolean https, boolean mismatch,
                      boolean ipAddress, boolean shortener) {
}
