package com.cyberquest.engine;

/**
 * A supplied priority summary. This record does not select a device or a fix.
 *
 * @param ip IP address of the device selected by the analyzer
 * @param firstFixCode identifier of the first recommended fix
 */
public record MostDangerous(String ip, String firstFixCode) {
}
