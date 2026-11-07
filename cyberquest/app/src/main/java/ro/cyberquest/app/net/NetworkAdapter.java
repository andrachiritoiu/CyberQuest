package ro.cyberquest.app.net;

/**
 * Singurul loc din cod care stie de sistemul de operare pentru retea.
 * Implementari: LinuxNetworkAdapter (A, ip -j route / ip -j addr / SSID),
 * WindowsNetworkAdapter (C, Get-NetRoute / netsh wlan), MockNetworkAdapter (teste, dezvoltare).
 *
 * <p>Reguli pentru implementari: comenzile externe se construiesc doar ca lista de argumente
 * pentru ProcessBuilder, cu timeout; daca o valoare nu se poate afla, campul ramane null
 * (ScopeGuard refuza atunci scanarea), nu se arunca exceptie.
 */
public interface NetworkAdapter {

    NetworkInfo detect();
}
