package com.cyberquest.engine;

import com.cyberquest.engine.analysis.B6AnalysisTest;
import com.cyberquest.engine.analysis.DetectionEngineTest;
import com.cyberquest.engine.mission.MissionEngineTest;
import com.cyberquest.engine.analysis.OfficialDetectionRulesTest;
import com.cyberquest.engine.batch.BatchAnalysisTest;
import org.junit.jupiter.api.Test;

/**
 * Testele motorului scrise cu main() (B) nu sunt descoperite de JUnit, deci ./mvnw test nu le rula
 * si nu protejau main. Aici le rulam pe toate: orice AssertionError sau exceptie face build-ul rosu.
 */
class MainStyleSuiteTest {

    @Test
    void nmapXmlParser() throws Exception {
        NmapXmlParserTest.main(new String[0]);
    }

    @Test
    void detectionEngine() {
        DetectionEngineTest.main(new String[0]);
    }

    @Test
    void officialDetectionRules() throws Exception {
        OfficialDetectionRulesTest.main(new String[0]);
    }

    @Test
    void batchAnalysisAndCsv() throws Exception {
        BatchAnalysisTest.main(new String[0]);
    }

    @Test
    void b6AnalysisPolicies() throws Exception {
        B6AnalysisTest.main(new String[0]);
    }

    @Test
    void b7Robustness() throws Exception {
        B7RobustnessTest.main(new String[0]);
    }

    @Test
    void b8MissionEngine() throws Exception {
        MissionEngineTest.main(new String[0]);
    }
}
