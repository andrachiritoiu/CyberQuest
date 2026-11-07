package ro.cyberquest.app.history;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** A8 defect 2: MAC-urile complete din raw_xml sunt mascate, fara sa atinga IPv6 sau numarul de linii. */
class RawXmlMacMaskTest {

    @Test
    void fullMacsAreMasked() {
        assertEquals("<address addr=\"AA:BB:CC:xx:xx:xx\" addrtype=\"mac\"/>",
                ImportService.maskMacs("<address addr=\"AA:BB:CC:DD:EE:FF\" addrtype=\"mac\"/>"));
        assertEquals("addr=\"11:22:33:xx:xx:xx\"", ImportService.maskMacs("addr=\"11-22-33-44-55-66\""));
        assertEquals("addr=\"AB:CD:EF:xx:xx:xx\"", ImportService.maskMacs("addr=\"ab:cd:ef:01:23:45\""));
    }

    @Test
    void ipv6AndOtherValuesAreUntouched() {
        for (String s : new String[]{
                "addr=\"fe80::aa:bb:cc:dd:ee:ff\"",
                "addr=\"2001:db8:aa:bb:cc:dd:ee:ff:1\"",
                "addr=\"192.168.1.1\"",
                "AA:BB:CC:xx:xx:xx",
                "version=\"12:34:56\""}) {
            assertEquals(s, ImportService.maskMacs(s));
        }
    }

    @Test
    void lineCountIsUnchanged() {
        String xml = "<host>\n<address addr=\"AA:BB:CC:DD:EE:FF\" addrtype=\"mac\"/>\n<ports>\n</ports>\n</host>";
        assertEquals(xml.split("\n", -1).length, ImportService.maskMacs(xml).split("\n", -1).length);
    }
}
