package ro.cyberquest.engine.eml;

/**
 * Un salt din lantul Received: doar numele declarate dupa "from" si "by" (pot fi falsificate).
 * Oricare poate fi null.
 */
public record EmlReceivedHop(String from, String by) {
}
