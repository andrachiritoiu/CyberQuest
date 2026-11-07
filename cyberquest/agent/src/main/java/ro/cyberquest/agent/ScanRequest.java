package ro.cyberquest.agent;

// Authorization is explicit per scan, in addition to the local token.
public record ScanRequest(String target, Boolean confirm) { }
