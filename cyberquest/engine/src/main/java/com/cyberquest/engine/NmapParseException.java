package com.cyberquest.engine;

/** Checked error for unreadable, oversized, unsafe, or invalid Nmap XML input. */
public class NmapParseException extends Exception {
    private static final long serialVersionUID = 1L;

    public NmapParseException(String message) {
        super(message);
    }

    public NmapParseException(String message, Throwable cause) {
        super(message, cause);
    }
}
