export const en = {
  "app.name": "CyberQuest",
  "nav.management": "Management",
  "nav.connectAgent": "Connect Agent",
  "app.tagline": "Secure networks, simply explained.",

  "nav.section": "Workspace",
  "nav.dashboard": "Dashboard",
  "nav.scan": "Network Scan",
  "nav.networkMap": "Network Map",
  "nav.devices": "Devices",
  "nav.findings": "Security Findings",
  "nav.topology": "Network Topology",
  "nav.history": "Scan History",
  "nav.education": "Security Education",
  "nav.settings": "Settings",
  "account.title": "Account settings",
  "account.subtitle": "Your local profile and display preferences.",
  "account.menu": "Account menu",
  "account.myAccount": "My Account",
  "account.editProfile": "Edit Profile",
  "account.darkMode": "Dark mode",
  "account.logout": "Log out",
  "account.logoutError": "Sign out failed. Please try again.",
  "account.username": "Username",
  "account.email": "Email",
  "account.readOnlyNote":
    "Username, email and account type are managed by the local account service. Profile editing is not available without a backend profile endpoint.",
  "account.preferencesTitle": "Preferences",
  "account.preferencesBody": "Theme and language are stored in this browser.",
  "account.theme": "Theme",
  "account.language": "Language",
  "account.accountTypeNote":
    "Account type changes the workspace experience only. It does not grant additional backend roles or permissions.",
  "account.securityTitle": "Account security",
  "account.securityBody":
    "Passwords are stored as salted PBKDF2 hashes. The session cookie is HttpOnly, and sign-out invalidates the session.",
  "nav.soon": "Soon",
  "nav.aria": "Main navigation",

  "header.menu": "Open navigation",
  "header.mode": "Interface mode",
  "header.language": "Language",
  "header.signOut": "Sign out",
  "header.signOutError": "Sign out failed. Please try again.",
  "header.familySpace": "Family workspace",
  "header.enterpriseSpace": "Security operations",

  "mode.family": "Family",
  "mode.enterprise": "Enterprise",
  "lang.ro": "Romanian",
  "lang.en": "English",

  "page.dashboard": "Dashboard",
  "page.scan": "Network Scan",
  "page.devices": "Devices",
  "page.findings": "Security Findings",
  "page.history": "Scan History",
  "page.education": "Security Education",
  "page.settings": "Settings",
  "page.notFound": "Page not found",

  "common.close": "Close",
  "common.skipToContent": "Skip to main content",
  "common.notProvided": "Not provided",
  "common.unknown": "Unknown",
  "common.backToDashboard": "Back to dashboard",
  "common.retry": "Try again",
  "common.loading": "Loading…",
  "common.errorTitle": "We couldn't load the scan",
  "common.errorBody": "The scan data could not be read. Please try again.",
  "common.emptyTitle": "No scan data yet",
  "common.emptyBody":
    "Once a scan completes, the devices and findings will appear here.",

  "comingSoon.badge": "In development",
  "comingSoon.title": "Coming soon",
  "comingSoon.body":
    "This area is part of the CyberQuest roadmap and will be shipped in an upcoming story.",
  "comingSoon.hint":
    "In the meantime, explore the demo dashboard to see the network overview in both modes.",

  "notFound.title": "We couldn't find that page",
  "notFound.body": "The address may be incorrect, or the page may have moved.",

  "overview.title": "Network security overview",
  "overview.subtitleCompleted": "{network} · last scan {time}",
  "overview.subtitleRunning": "{network} · scan in progress",
  "overview.subtitleFailed": "{network} · scan failed",
  "overview.subtitleUnknown": "{network} · scan status unavailable",
  "overview.metaDuration": "Duration {seconds}s",
  "overview.metaSubnet": "Subnet {subnet}",
  "overview.assetsCount": "Assets: {count}",
  "overview.findingsCount": "Findings: {count}",
  "overview.criticalCount": "Critical: {count}",

  "dashboard.network": "Network",
  "dashboard.lastScan": "Last scan",
  "dashboard.duration": "Duration",
  "dashboard.subnet": "Subnet",
  "dashboard.scoreOutOf": "out of 100",

  "score.kicker": "Security score",
  "score.notAvailable": "Not available yet",
  "score.notAvailableShort": "N/A",
  "score.runningBody": "The score will appear when the scan finishes.",
  "score.completedUnavailableBody":
    "The scan engine did not return a score for this scan.",
  "score.failedBody": "The scan failed before a score was available.",
  "score.familyExplanation":
    "This score comes from the scan engine. A higher score means fewer reported risks.",
  "score.enterpriseExplanation":
    "Reported by the scan engine on a 0–100 scale. CyberQuest does not calculate this value.",
  "score.statusUnavailable": "Status not provided",

  "risk.kicker": "Current risk level",
  "risk.running": "Scan in progress",
  "risk.runningFamily":
    "Your network is being analyzed. Results will appear when the scan finishes.",
  "risk.runningEnterprise":
    "Scan is running. No risk assessment is available until results are returned.",
  "risk.failed": "Scan failed",
  "risk.failedFamily":
    "The scan did not finish, so we cannot assess your network right now.",
  "risk.failedEnterprise":
    "Scan execution failed. No security classification is available for this run.",
  "risk.unavailable": "Risk level unavailable",
  "risk.unavailableBody":
    "The scan engine did not return enough information to classify the network risk.",
  "risk.secureFamily":
    "No elevated risk was reported. Keep devices updated to stay this way.",
  "risk.secureEnterprise":
    "The scan engine classified the network as secure.",
  "risk.attentionFamily":
    "Some devices may be exposed to security risks. Review the findings below.",
  "risk.attentionEnterprise":
    "Security posture requires attention. Review the prioritized findings.",
  "risk.criticalFamily":
    "Your network needs urgent attention. Start with the first step below.",
  "risk.criticalEnterprise":
    "A critical risk classification was reported. Immediate remediation is advised.",
  "risk.familyFooter":
    "Based on {devices} devices and {findings} reported findings.",
  "risk.enterpriseFooter":
    "{devices} assets · {findings} findings in scope",
  "risk.safe": "Protected",
  "risk.attention": "Needs a check",
  "risk.highRisk": "High risk",

  "status.secure": "Secure",
  "status.attention": "Needs attention",
  "status.critical": "Critical",

  "severity.critical": "Critical",
  "severity.high": "High",
  "severity.medium": "Medium",
  "severity.low": "Low",
  "severity.info": "Info",
  "severity.unknown": "Unknown",
  "severity.family.critical": "Urgent",
  "severity.family.high": "Important",
  "severity.family.medium": "Worth fixing",
  "severity.family.low": "Minor",
  "severity.family.info": "Information",

  "device.category.router": "Router",
  "device.category.laptop": "Laptop",
  "device.category.smartphone": "Smartphone",
  "device.category.tv": "Smart TV",
  "device.category.camera": "Security camera",
  "device.category.printer": "Printer",
  "device.category.other": "Device",

  "priority.kickerFamily": "Most dangerous device",
  "priority.kickerEnterprise": "Most dangerous asset",
  "priority.familyBody":
    "This device has a reported security issue that should be reviewed.",
  "priority.highestSeverity": "Highest severity",
  "priority.relatedFinding": "Related finding",
  "priority.hostname": "Hostname",
  "priority.ip": "IP address",
  "priority.type": "Device type",
  "priority.multiple.title": "Priority device unavailable",
  "priority.multiple.body":
    "Multiple devices share the highest reported severity ({severity}). The scan does not identify a single priority device.",
  "priority.unavailable.title": "Priority device unavailable",
  "priority.unavailable.body":
    "The scan does not provide enough information to identify a single highest-risk device.",

  "action.kickerFamily": "What to do first",
  "action.kickerEnterprise": "What to fix first",
  "action.recommended": "Recommended action",
  "action.unavailable.title": "No recommended action available",
  "action.unavailable.body":
    "This scan did not include remediation guidance for any finding.",
  "action.noAutoNote":
    "CyberQuest does not apply remediation automatically.",

  "findings.title": "Security findings",
  "findings.subtitle": "Reported findings: {count}",
  "findings.severityBreakdown": "Severity breakdown",
  "findings.empty.title": "No findings reported",
  "findings.empty.body":
    "This scan did not report any security findings. That does not by itself guarantee the network is fully secure.",
  "findings.table.severity": "Severity",
  "findings.table.finding": "Finding",
  "findings.table.asset": "Asset",
  "findings.table.code": "Code",
  "findings.table.recommendation": "Recommendation",
  "findings.noRecommendation": "No recommendation provided",
  "findings.detailsUnavailable": "Details not provided",
  "findings.noAsset": "No device associated",

  "findings.page.title": "Security findings",
  "findings.page.subtitle":
    "Technical findings from {network}, scanned {time}.",
  "findings.page.subtitleEmpty": "Technical findings from the selected scan.",
  "findings.page.filters": "Filters",
  "findings.page.results": "{count} of {total} findings",
  "findings.page.searchLabel": "Search",
  "findings.page.searchPlaceholder": "Code, title, IP or hostname",
  "findings.page.severityFilter": "Severity",
  "findings.page.deviceFilter": "Device",
  "findings.page.codeFilter": "Code",
  "findings.page.allSeverities": "All severities",
  "findings.page.allDevices": "All devices",
  "findings.page.allCodes": "All codes",
  "findings.page.reset": "Reset filters",
  "findings.page.selectScan": "Scan",
  "findings.page.ipColumn": "IP address",
  "findings.page.port": "Port",
  "findings.page.points": "Points",
  "findings.page.actions": "Actions",
  "findings.page.viewEvidence": "View evidence",
  "findings.page.viewEvidenceAria": "View evidence for {code}",
  "findings.page.openWorkspace": "Open findings",
  "findings.page.sortBy": "Sort by {column}",
  "findings.page.tableCaption": "Security findings for scan {id}",
  "findings.page.noResults.title": "No findings match these filters",
  "findings.page.noResults.body":
    "Adjust the filters or reset them to see every finding in this scan.",

  "finding.detail.kicker": "Findings workspace",
  "finding.detail.points": "Points",
  "finding.detail.viewScan": "View scan",
  "finding.detail.viewTrace": "Scan trace",
  "finding.detail.scanInfo": "Scan information",
  "finding.detail.scanStatus": "Scan status",
  "finding.detail.port": "Port",
  "finding.detail.protocol": "Protocol",
  "finding.detail.evidenceLine": "XML line",
  "finding.detail.scanDate": "Scan date",
  "finding.detail.scanFile": "Scan file",
  "finding.detail.scanSource": "Scan source",
  "finding.detail.untrustedFileNote":
    "The scan file name is shown as plain text, exactly as reported by the backend.",
  "finding.detail.description": "Description",
  "finding.detail.descriptionUnavailable":
    "No description was reported for this finding.",
  "finding.detail.explanation": "Why it matters",
  "finding.detail.evidence": "Evidence",
  "finding.detail.evidenceUnavailable":
    "No evidence text was reported for this finding.",
  "finding.detail.xmlExcerpt": "XML excerpt",
  "finding.detail.xmlPending": "Loading the recorded XML evidence…",
  "finding.detail.xmlUnavailable":
    "No recorded XML evidence is available for this scan.",
  "finding.detail.xmlNotLocated":
    "The recorded trace does not locate this finding in the XML.",
  "finding.detail.remediation": "Backend remediation guidance",
  "finding.detail.remediationUnavailable":
    "The backend did not provide remediation guidance for this finding.",
  "finding.detail.steps": "Remediation steps",
  "finding.detail.back": "Back to findings",
  "finding.detail.notFoundTitle": "Finding not found",
  "finding.detail.notFoundBody":
    "This finding is not present in the selected scan.",

  "trace.kicker": "Scan trace",
  "trace.title": "How this result was produced",
  "trace.subtitle":
    "Recorded backend stages, in the order they ran. Expand a stage to see its data.",
  "trace.stageCount": "{count} stages",
  "trace.noDetail": "No details were recorded for this stage.",
  "trace.unavailable.title": "Scan trace unavailable",
  "trace.unavailable.body":
    "The backend did not record a trace for this scan. Demo scans do not include one.",
  "trace.error.title": "Scan trace could not be loaded",
  "trace.error.body":
    "The trace request failed. The rest of the scan data is unaffected.",
  "trace.retry": "Retry trace",
  "trace.stage.start": "Scan started",
  "trace.stage.xml_read": "XML read",
  "trace.stage.rules": "Rules applied",
  "trace.stage.score": "Score computed",
  "trace.stage.history_compared": "History compared",
  "trace.stage.report": "Report stored",
  "trace.detail.source": "Source",
  "trace.detail.file": "File",
  "trace.detail.bytes": "Bytes",
  "trace.detail.hosts": "Hosts",
  "trace.detail.open_ports": "Open ports",
  "trace.detail.rules": "Rules",
  "trace.detail.findings": "Findings",
  "trace.detail.codes": "Finding codes",
  "trace.detail.located_in_xml": "Located in XML",
  "trace.detail.formula": "Formula",
  "trace.detail.points": "Points",
  "trace.detail.network_score": "Network score",
  "trace.detail.previous_scan_id": "Previous scan",
  "trace.detail.score_delta": "Score delta",
  "trace.detail.findings_resolved": "Findings resolved",
  "trace.detail.findings_new": "New findings",
  "trace.detail.devices_new": "New devices",
  "trace.detail.stored": "Report stored",
  "trace.detail.most_dangerous_ip": "Priority IP",
  "trace.detail.first_fix_code": "First fix code",

  "topology.title": "Network topology",
  "topology.subtitle":
    "Logical view of {network}, from the scan on {time}.",
  "topology.subtitleEmpty":
    "Logical view of the devices reported by this scan.",
  "topology.selectScan": "Scan",
  "topology.devices": "{count} devices",
  "topology.canvasLabel": "Network topology diagram with {count} devices",
  "topology.gateway": "Router / gateway",
  "topology.networkNode": "Scanned network",
  "topology.networkNote":
    "Neutral node: the backend did not identify a single router.",
  "topology.viewDetails": "View details",
  "topology.viewDetailsAria": "View details for {device}",
  "topology.selectDevice": "Highlight {device} in the topology",
  "topology.disclaimer.title": "Logical network membership",
  "topology.disclaimer.body":
    "Connections indicate network membership, not observed traffic.",
  "topology.gatewayNote":
    "A gateway is shown only when the backend reports exactly one device of type router. Otherwise devices are grouped under a neutral scanned-network node.",
  "topology.legend.title": "Legend",
  "topology.legend.subtitle":
    "How to read the topology, the risk indicators and the connection lines.",
  "topology.legend.gatewayNode": "Router / gateway node",
  "topology.legend.deviceNode": "Discovered device",
  "topology.legend.networkNode": "Scanned network node",
  "topology.legend.connection": "Logical connection",
  "topology.legend.connectionBody":
    "Network membership only. No traffic, flows or attacks are implied.",
  "topology.legend.deviceRiskTitle": "Backend device risk",
  "topology.legend.severityTitle": "Highest backend finding severity",
  "topology.legend.unassessedTitle": "Unknown / not assessed",
  "topology.legend.noRisk":
    "This scan reported no backend device risk and no findings for these devices.",
  "topology.legend.riskNote":
    "Risk badges reuse backend device risk when present, otherwise the highest backend finding severity for that device. CyberQuest never calculates a device risk score.",
  "topology.noDevices.title": "No devices reported",
  "topology.noDevices.body":
    "This completed scan did not report any devices, so there is no topology to draw.",
  "topology.risk.unassessed": "Not assessed",
  "topology.deviceList.title": "Devices in this scan",
  "topology.deviceList.subtitle":
    "Accessible list of every device shown in the diagram. Select a device to highlight its node.",
  "topology.deviceList.caption":
    "Devices in the network topology for scan {id}",
  "topology.deviceList.device": "Device",
  "topology.deviceList.ip": "IP address",
  "topology.deviceList.type": "Type",
  "topology.deviceList.risk": "Risk indicator",
  "topology.deviceList.actions": "Actions",
  "topology.deviceList.gateway": "Gateway",

  "report.download": "Download report",
  "report.downloading": "Generating PDF…",
  "report.ready": "Report downloaded.",
  "report.error": "The report could not be downloaded.",
  "report.unavailable": "The report is not available for this scan.",
  "report.aria": "Download report — PDF for scan {id}",

  "scan.running.title": "Scan in progress",
  "scan.running.body":
    "Your network is being analyzed. Security results will appear when available.",
  "scan.failed.title": "The scan did not complete",
  "scan.failed.bodyFamily":
    "We could not finish analyzing your network. No security conclusions are available for this attempt.",
  "scan.failed.bodyEnterprise":
    "Scan execution did not complete. No security assessment is available for this run.",
  "scan.failed.errorLabel": "Engine message",
  "scan.unknown.title": "Scan status unavailable",
  "scan.unknown.body":
    "The scan returned a status this interface does not recognize. No security conclusions are shown.",

  "devices.title": "Device inventory",
  "devices.subtitle": "Devices discovered on {network}",
  "devices.countLabel": "Devices reported: {count}",
  "devices.detailsTitle": "Device details",
  "devices.backToDevices": "Back to devices",
  "devices.col.device": "Device",
  "devices.col.ip": "IP address",
  "devices.col.type": "Device type",
  "devices.col.risk": "Risk level",
  "devices.col.mac": "MAC address (masked)",
  "devices.col.actions": "Actions",
  "devices.viewDetails": "View details",
  "devices.sortBy": "Sort by {column}",
  "devices.riskUnknown": "Risk level not provided",
  "devices.riskUnavailable":
    "This scan does not include per-device risk levels.",
  "devices.risk.safeFamily": "Looks protected.",
  "devices.risk.attentionFamily": "Could use a check.",
  "devices.risk.highRiskFamily": "Needs attention now.",
  "devices.macMaskedNote": "Partially hidden for privacy",
  "devices.noDevicesTitle": "No devices reported",
  "devices.noDevicesBody":
    "This scan completed without reporting any devices. This is not by itself a clean security result.",
  "devices.noScansTitle": "No scans available",
  "devices.noScansBody": "The backend did not return any scans to display.",
  "devices.notFoundTitle": "Device not found",
  "devices.notFoundBody":
    "This device is not part of the selected scan.",
  "devices.informationTitle": "Device information",
  "devices.hostname": "Hostname",
  "devices.hostnameUnknown": "Unknown",
  "devices.ip": "IP address",
  "devices.mac": "MAC address (masked)",
  "devices.type": "Device type",
  "devices.risk": "Risk level",
  "devices.vendor": "Vendor",
  "devices.model": "Model",
  "devices.os": "Operating system",
  "devices.lastSeen": "Last seen",
  "devices.scan": "Scan",
  "devices.portsTitle": "Open ports and services",
  "devices.portsSubtitle": "Detected during this scan.",
  "devices.portsEmpty": "No open ports were reported for this device.",
  "devices.col.port": "Port",
  "devices.col.protocol": "Protocol",
  "devices.col.service": "Service",
  "devices.col.version": "Version",
  "devices.notDetected": "Not detected",
  "devices.findingsTitle": "Findings for this device",
  "devices.findingsSubtitle":
    "Security findings associated with this device.",
  "devices.findingsEmpty":
    "No findings are associated with this device in this scan.",
  "devices.explanation": "Why it matters",
  "devices.noExplanation": "No explanation was provided.",
  "devices.evidenceFamily": "What we noticed",
  "devices.evidenceEnterprise": "Evidence",
  "devices.remediation": "Remediation",
  "devices.noRemediation": "No remediation guidance was provided.",
  "devices.code": "Code",
  "devices.description": "Description",
  "devices.severity": "Severity",

  "scan.page.titleFamily": "Check Your Network",
  "scan.page.titleEnterprise": "Network scanning",
  "scan.page.subtitleFamily":
    "Import a scan report or start an authorized network check.",
  "scan.page.subtitleEnterprise":
    "Import XML scan results or start a backend-authorized assessment.",

  "scan.import.title": "Import scan results",
  "scan.import.subtitleFamily":
    "Upload a CyberQuest XML report to see what was found on your network.",
  "scan.import.subtitleEnterprise":
    "Import a CyberQuest-compatible XML report. The backend validates and persists the results.",
  "scan.import.dropTitle": "Drag and drop your XML file here",
  "scan.import.dropHint": "XML files only · up to {size}",
  "scan.import.choose": "Choose file",
  "scan.import.replace": "Replace file",
  "scan.import.remove": "Remove",
  "scan.import.selected": "Selected file",
  "scan.import.upload": "Import scan",
  "scan.import.uploading": "Importing…",
  "scan.import.successTitle": "Scan imported",
  "scan.import.successBody":
    "The scan was imported and the results are ready.",
  "scan.import.successNoId":
    "The scan was imported, but the server did not return a scan ID. The scan list has been refreshed.",
  "scan.import.errorTitle": "Import failed",
  "scan.import.errorBody":
    "The scan could not be imported. Check the file and try again.",
  "scan.import.forbidden":
    "The server rejected this import (HTTP 403).",
  "scan.import.invalidType": "Choose an .xml file.",
  "scan.import.empty": "The selected file is empty.",
  "scan.import.tooLarge": "The file is larger than {size}.",
  "scan.import.invalidXml": "The file is not valid XML.",
  "scan.import.readError": "The file could not be read.",
  "scan.import.retryHint": "You can correct the file or retry.",

  "scan.live.title": "Start a live scan",
  "scan.live.subtitleFamily":
    "We scan only after you confirm that this network is yours or that you are authorized to check it.",
  "scan.live.subtitleEnterprise":
    "Start a backend-authorized assessment. The backend enforces target validation and guardrails.",
  "scan.live.start": "Start Scan",
  "scan.live.demoLabel":
    "Demo mode simulates an authorized live scan. No network operations are performed.",
  "scan.live.unavailableTitle": "Live scanning not available",
  "scan.live.unavailableBody":
    "No verified live-scan endpoint is documented in this build. XML import remains available.",
  "scan.live.confirmTitle": "Start an authorized scan?",
  "scan.live.confirmDescription":
    "This will ask the CyberQuest backend to assess the selected network.",
  "scan.live.targetTitle": "Detected network",
  "scan.live.target": "Target",
  "scan.live.interface": "Interface",
  "scan.live.ssid": "Wi-Fi name",
  "scan.live.localIp": "Your IP address",
  "scan.live.detecting": "Detecting the local network…",
  "scan.live.targetUnavailable":
    "Could not detect a scannable network. Check the backend and network connection.",
  "scan.live.targetMissing":
    "No scan target was reported. The backend guardrails cannot authorize a scan.",
  "scan.live.targetHint":
    "The backend validates this target against its guardrails and may reject it.",
  "scan.live.pointAuthorized":
    "A scan request is sent to the CyberQuest backend.",
  "scan.live.pointOwnership":
    "Only scan networks you own or are explicitly authorized to assess.",
  "scan.live.pointGuardrails":
    "The backend validates targets and may reject unauthorized scans.",
  "scan.live.authorization":
    "I confirm that I own this network or have permission to scan it.",
  "scan.live.cancel": "Cancel",
  "scan.live.confirm": "Confirm & Start Scan",
  "scan.live.starting": "Starting…",
  "scan.live.errorTitle": "Scan could not start",
  "scan.live.errorBody": "The scan request failed. No scan was started.",
  "scan.live.forbidden": "The backend rejected this scan (HTTP 403).",
  "scan.live.startedTitle": "Live scan started",
  "scan.live.startedBody":
    "The scan is running. Results will appear when the backend finishes.",

  "scan.list.title": "Recent scans",
  "scan.list.subtitle": "Scans returned by the backend.",
  "scan.list.refresh": "Refresh",
  "scan.list.loading": "Loading scans…",
  "scan.list.emptyTitle": "No scans yet",
  "scan.list.emptyBody":
    "Import an XML report or start an authorized live scan.",
  "scan.list.errorTitle": "Scan list unavailable",
  "scan.list.viewResults": "View results",
  "scan.list.viewDevices": "View devices",

  "scan.status.running": "Running",
  "scan.status.completed": "Completed",
  "scan.status.failed": "Failed",
  "scan.status.unknown": "Unknown",
  "scan.details.backToScan": "Back to scanning",

  "theme.switchToDark": "Switch to dark theme",
  "theme.switchToLight": "Switch to light theme",
  "theme.dark": "Dark",
  "theme.light": "Light",

  "nav.notifications": "Notifications",
  "nav.academy": "Kids Academy",
  "nav.senior": "Senior Mode",
  "nav.phishingAwareness": "Phishing Awareness",
  "nav.logsEmail": "Logs & Email",
  "nav.emailFindings": "Email Findings",
  "networkMap.worldTitle": "World network overview",
  "networkMap.worldSubtitle":
    "Schematic overview. The local network is listed separately because private IP addresses carry no geographic coordinates.",
  "networkMap.schematicBadge": "Schematic overview",
  "networkMap.mapKicker": "World map",
  "networkMap.mapTitle": "Global context, no location claims",
  "networkMap.noGeolocation": "No geolocation",
  "networkMap.decorativeBadge": "Decorative arcs",
  "networkMap.decorativeNodes": "Glowing nodes — decorative",
  "networkMap.decorativeArcs":
    "Arcs — decorative, not observed traffic",
  "networkMap.decorativeNote":
    "Glowing nodes and arcs are a visual device only. They do not represent monitored hosts, traffic, attacks or locations.",
  "networkMap.mapHudGrid": "Schematic grid",
  "networkMap.mapHudNoGeo": "No geolocation",
  "networkMap.mapHudPrivate": "Private IP · unlocated",
  "networkMap.mapHudScope": "Global context",
  "networkMap.mapLocalUnlocated": "Local network not placed on map",
  "networkMap.mapBadgeLocalOnly": "Local-only data",
  "networkMap.mapBadgeNoCdn": "No external assets",
  "networkMap.locationUnavailable": "Location unavailable",
  "networkMap.mapAria":
    "Schematic world map with abstract continents. The local network is not placed on the map.",
  "networkMap.mapNote":
    "Decorative schematic only. No third-party geolocation lookup is performed.",
  "networkMap.unlocatedTitle": "Unlocated networks",
  "networkMap.unlocatedCount": "unlocated",
  "networkMap.unlocatedBody":
    "Private IPv4 addresses do not contain location data. The selected network is shown here instead of being assigned a false location.",
  "networkMap.myNetwork": "My network",
  "networkMap.noScanTitle": "No network scan available",
  "networkMap.noScanBody":
    "No scan data. No network location is invented.",
  "networkMap.deviceCount": "{count} devices",
  "networkMap.openLocal": "Open local network",
  "networkMap.openScanner": "Open scanner",
  "networkMap.legendTitle": "Legend",
  "networkMap.legendSchematic":
    "Schematic map — decorative, not a location claim",
  "networkMap.legendLocal": "My network — location unavailable",
  "networkMap.legendLogical": "Logical network membership",
  "networkMap.disclaimer":
    "Connections represent logical network membership, not observed traffic.",
  "networkMap.backToWorld": "Back to world map",
  "page.notifications": "Notifications",
  "page.academy": "Kids Academy",
  "page.senior": "Senior Mode",

  "academy.eyebrow": "Kids Academy",
  "academy.welcomeTitle": "Hi! I'm CyberBot.",
  "academy.welcomeBody":
    "Ready for a cybersecurity adventure? Learn to spot tricks, build strong passwords, and keep your family safe online.",
  "academy.demoBadge": "Demo preview",
  "academy.demoProgressNote":
    "XP is saved only in this browser and is not sent to the backend.",
  "academy.level": "Level {level}",
  "academy.xp": "{xp} XP",
  "academy.progressLabel": "Learning progress",
  "academy.exploreGames": "Explore mini-games",
  "academy.backToFamily": "Family dashboard",
  "academy.tipLabel": "CyberBot's tip",
  "academy.tip":
    "Never share your password — not even with a friend.",
  "academy.missionsTitle": "Learning missions",
  "academy.missionsSubtitle":
    "Your adventure path. Missions open as mini-games arrive.",
  "academy.game.phishing.title": "Phishing Detective",
  "academy.game.phishing.description":
    "Spot suspicious emails and choose what to do next.",
  "academy.game.password.title": "Password Hero",
  "academy.game.password.description":
    "Learn what makes a password strong and safe.",
  "academy.game.danger.title": "Spot the Danger",
  "academy.game.danger.description":
    "Find risky links, websites and online situations.",
  "academy.mission": "Mission {number}",
  "academy.gamesTitle": "Mini-game previews",
  "academy.gamesSubtitle":
    "Three adventures are being prepared for you.",
  "academy.preview": "Preview",
  "academy.comingSoon": "Coming soon",
  "academy.achievementsTitle": "Achievement badges",
  "academy.achievementsSubtitle":
    "Earned from learning activities you actually completed.",
  "academy.badge.firstSteps": "First Steps",
  "academy.badge.phishingPro": "Phishing Pro",
  "academy.badge.passwordMaster": "Password Master",
  "academy.badge.safeExplorer": "Safe Explorer",
  "academy.locked": "Locked",
  "academy.completedTitle": "Completed lessons",
  "academy.completedEmpty":
    "No lessons completed yet. Start a learning mission in one of the zones.",
  "academy.preview.comingSoonTitle": "This mini-game is coming soon",
  "academy.preview.comingSoonBody":
    "The Academy layout, missions and navigation are ready. Full gameplay will arrive in a dedicated story.",
  "academy.preview.learnTitle": "What you will learn",
  "academy.preview.learnClues": "Read the clues carefully.",
  "academy.preview.learnChoice": "Choose the safest action.",
  "academy.preview.learnFeedback": "Learn from instant feedback.",
  "academy.preview.back": "Back to Kids Academy",
  "academy.preview.startDisabled": "Start mini-game",
  "academy.notFoundTitle": "Mini-game not found",
  "academy.notFoundBody": "This Academy adventure does not exist.",

  "senior.brandEyebrow": "Senior Mode",
  "senior.welcomeTitle": "Welcome. We're here to help.",
  "senior.welcomeBody":
    "Simple information and clear steps to help you stay safe online.",
  "senior.backFamily": "Back to family dashboard",
  "senior.openAcademy": "Visit Kids Academy",
  "senior.message.title": "Check a suspicious message",
  "senior.message.body":
    "Paste an email or text message and see whether it looks like a scam.",
  "senior.message.comingSoon": "Coming soon",
  "senior.message.note":
    "This checker is not available yet. We will not pretend to analyse a message.",
  "senior.network.title": "My network safety",
  "senior.network.loading": "Loading your latest scan…",
  "senior.network.error": "We could not load your latest scan.",
  "senior.network.retry": "Try again",
  "senior.network.score": "Security score",
  "senior.network.devices": "{count} devices were found.",
  "senior.network.statusSecure": "Your network looks well protected.",
  "senior.network.statusAttention": "Some devices need a check.",
  "senior.network.statusCritical": "Some devices need attention soon.",
  "senior.network.statusUnknown": "There is no risk summary for this scan.",
  "senior.network.running":
    "A scan is still running. Please check again soon.",
  "senior.network.failed": "The last scan did not finish.",
  "senior.network.noScan": "There is no scan to show yet.",
  "senior.network.startScan": "Check my network",
  "senior.network.viewDevices": "See my devices",
  "senior.tips.title": "Safety tips",
  "senior.tips.1":
    "Never share your password or bank codes with anyone.",
  "senior.tips.2":
    "A real bank will never ask for your password by email.",
  "senior.tips.3": "Keep your phone, computer and router updated.",
  "senior.action.title": "What should I do?",
  "senior.action.none":
    "There is no urgent action in the latest scan.",
  "senior.action.error": "We cannot suggest a next step right now.",
  "senior.action.openDashboard": "Open my family dashboard",

  "history.subtitle":
    "Review previous scans, follow score trends and compare security findings.",
  "history.totalCount": "{count} scans",
  "history.completedCount": "{count} completed",
  "assistant.title": "Ask about your scan",
  "assistant.subtitle":
    "The assistant answers only from the scan you choose. It never changes findings or the score.",
  "assistant.loadingScans": "Loading your scans…",
  "assistant.noScans": "There is no finished scan yet. Run or import a scan first, then ask here.",
  "assistant.scansError": "Your scans could not be loaded. Try again later.",
  "assistant.scanLabel": "Scan to ask about",
  "assistant.suggestionsLabel": "Suggested questions",
  "assistant.suggest.dangerous": "Which device is the most dangerous?",
  "assistant.suggest.first": "What should I do first?",
  "assistant.suggest.score": "What is my network score?",
  "assistant.suggest.finding": "What does SSH_OPEN mean?",
  "assistant.conversationLabel": "Conversation with the assistant",
  "assistant.you": "You",
  "assistant.sourceLlm": "Answer generated with AI",
  "assistant.sourceFallback": "Answer from built-in rules",
  "assistant.thinking": "Looking at the scan…",
  "assistant.error": "The assistant could not answer. Try again.",
  "assistant.questionLabel": "Your question",
  "assistant.placeholder": "For example: is it safe that my printer has port 9100 open?",
  "assistant.send": "Ask",
  "assistant.privacyNote":
    "The conversation is not saved. Only the minimum scan data is sent, with no MAC addresses.",
  "history.delete.button": "Delete my history",
  "history.delete.title": "Delete the whole history?",
  "history.delete.body":
    "All saved scans, devices, findings and alerts are deleted from this laptop. This cannot be undone.",
  "history.delete.confirm": "Delete",
  "history.delete.cancel": "Cancel",
  "history.delete.error": "The history could not be deleted. Try again.",
  "history.allScans": "All scans",
  "history.allScansSubtitle":
    "Scans returned by the backend, newest first.",
  "history.table.date": "Date",
  "history.table.network": "Network",
  "history.table.score": "Score",
  "history.table.status": "Status",
  "history.table.findings": "Findings",
  "history.table.scanId": "Scan ID",
  "history.table.actions": "Actions",
  "history.scoreUnavailable": "Not available",
  "history.viewDetails": "View details",
  "history.compareAction": "Compare",
  "history.notCompleted":
    "Results will appear after the scan completes.",
  "history.emptyTitle": "No scans yet",
  "history.emptyBody":
    "After a network scan or XML import, scans will appear here.",
  "history.chart.titleFamily": "How your score changed",
  "history.chart.titleEnterprise": "Security score evolution",
  "history.chart.eyebrow": "Score trend",
  "history.chart.subtitle":
    "Completed scans with a reported score only. Missing scores are not shown.",
  "history.chart.points": "{count} completed scans",
  "history.chart.emptyTitle": "No score history yet",
  "history.chart.emptyBody":
    "Completed scans with a backend-provided score will appear here.",
  "history.chart.findings": "Findings",
  "history.compare.eyebrow": "Comparison",
  "history.compare.title": "Before / After",
  "history.compare.subtitle":
    "Choose two completed scans. Only backend values are compared.",
  "history.compare.selectBefore": "Earlier scan",
  "history.compare.selectAfter": "Later scan",
  "history.compare.before": "Before",
  "history.compare.after": "After",
  "history.compare.improvement": "Security improvement",
  "history.compare.decline": "Security change",
  "history.compare.noChange": "No score change",
  "history.compare.points": "{points} points",
  "history.compare.scoresUnavailable": "Score difference unavailable",
  "history.compare.unavailableTitle": "Not enough completed scans",
  "history.compare.unavailableBody":
    "At least two completed scans are needed for a comparison.",
  "history.compare.newCountOne": "1 new finding",
  "history.compare.newCountOther": "{count} new findings",
  "history.compare.noLongerCountOne":
    "1 finding no longer reported",
  "history.compare.noLongerCountOther":
    "{count} findings no longer reported",
  "history.compare.newTitle": "New findings",
  "history.compare.persistentTitle": "Still detected",
  "history.compare.noLongerTitle": "No longer detected",
  "history.compare.newHintFamily":
    "New problems found in the later scan.",
  "history.compare.newHintEnterprise":
    "Findings present only in the later scan.",
  "history.compare.persistentHintFamily":
    "Problems found in both scans.",
  "history.compare.persistentHintEnterprise":
    "Findings confirmed by both scans.",
  "history.compare.noLongerHintFamily":
    "Problems not found in the later scan. This does not always mean they were fixed.",
  "history.compare.noLongerHintEnterprise":
    "Present earlier, absent later. Absence is not proof of remediation.",
  "history.compare.newEmpty": "No new findings.",
  "history.compare.persistentEmpty":
    "No findings remain in both scans.",
  "history.compare.noLongerEmpty": "No findings dropped out.",
  "history.compare.noLongerNote":
    "A finding that is no longer detected is not proof that the vulnerability was fixed.",

  "history.compare.deviceChanges": "Device changes",
  "history.compare.deviceCounts":
    "Devices before: {before} · Devices after: {after}",
  "history.compare.devicesNew": "New devices",
  "history.compare.devicesGone": "Devices no longer detected",
  "history.compare.devicesNewEmpty": "No new devices.",
  "history.compare.devicesGoneEmpty": "No devices disappeared.",
  "history.compare.devicesChanged": "Possible identity changes",
  "history.compare.devicesChangedHint":
    "The same IP may have been reassigned to a different device; these are not counted as new or removed.",
  "history.compare.devicesChangedEmpty": "No identity changes.",
  "history.compare.portChanges": "Port changes",
  "history.compare.portsOpened": "Newly opened ports",
  "history.compare.portsConfirmedClosed": "Confirmed closed ports",
  "history.compare.portsNoLongerOpen": "Ports no longer reported open",
  "history.compare.portsInconclusive": "Inconclusive port states",
  "history.compare.portsOpenedEmpty": "No newly opened ports.",
  "history.compare.portsConfirmedEmpty": "No confirmed closed ports.",
  "history.compare.portsNoLongerEmpty":
    "No previously open ports dropped out.",
  "history.compare.portsInconclusiveEmpty": "No inconclusive port states.",
  "history.compare.portsNote":
    "Only explicitly closed ports are confirmed. A port missing from the later scan is not proof that it is closed; filtered or open|filtered states are inconclusive.",
  "history.compare.portLabel": "Port {port}",
  "history.compare.portWas": "was {state}",
  "history.compare.portWasNotPresent": "not present in the earlier scan",
  "history.compare.portStateUnknown": "state not reported",
  "history.compare.detailsLoading": "Loading device and port changes…",
  "history.compare.detailsUnavailable":
    "Detailed device and port changes are unavailable for this comparison; scores and findings are still shown.",
  "history.compare.unverifiedTitle": "Findings not confirmed",
  "history.compare.unverifiedHint":
    "These findings belonged to devices that disappeared from the later scan. They are not proof of remediation.",
  "history.compare.identityBefore": "Before",
  "history.compare.identityAfter": "After",

  "notifications.title": "Notifications",
  "notifications.subtitle": "Alerts generated from your scan data.",
  "notifications.aria": "Notifications, {count} unread",
  "notifications.unreadLabel": "Unread",
  "notifications.markAllRead": "Mark all as read",
  "notifications.markRead": "Mark as read",
  "notifications.viewAll": "View all notifications",
  "notifications.viewScan": "View scan",
  "notifications.loading": "Loading alerts…",
  "notifications.emptyTitle": "You're all caught up",
  "notifications.emptyBody": "No security alerts right now.",
  "notifications.errorTitle": "Notifications unavailable",
  "notifications.errorBody":
    "We couldn't load alerts from the scan data.",
  "notifications.generatedNoteTitle": "Generated from scan data",
  "notifications.generatedNote":
    "These alerts are created in this app from available scans. No emails or push notifications are sent.",
  "notifications.backendNote":
    "These alerts are generated by the CyberQuest backend from scan events. No emails or push notifications are sent.",
  "notifications.typeAlert": "Alert",
  "notifications.event.highFinding": "High-risk finding",
  "notifications.event.scoreBelow": "Score below threshold",
  "notifications.event.newDevice": "New device",
  "notifications.event.newPort": "New open port",
  "notifications.event.findingResolved": "Finding resolved",
  "notifications.event.generic": "Security alert",
  "notifications.findingTitleFamily":
    "Your network has a new security issue.",
  "notifications.findingTitleEnterprise":
    "New {severity} finding detected.",
  "notifications.scanCompletedTitle": "Scan completed",
  "notifications.scanCompletedBody":
    "A new scan of {network} is ready.",
  "notifications.scanFailedTitle": "Scan failed",
  "notifications.scanFailedBody":
    "The scan of {network} did not complete.",
  "notifications.typeCompleted": "Completed",
  "notifications.typeFailed": "Failed",

  "family.dashboard.eyebrow": "Family space",
  "family.dashboard.title": "Your home network at a glance",
  "family.dashboard.subtitle": "A simple view of what the last scan found.",
  "family.dashboard.greeting": "Hi! Let's keep your home safe.",
  "family.dashboard.scoreKicker": "Network safety score",
  "family.dashboard.scoreBody":
    "This score comes from the last network scan. Learning missions never change it.",
  "family.dashboard.safeQuestion": "Is my home network safe?",
  "family.dashboard.deviceQuestion": "Which device needs attention?",
  "family.dashboard.actionQuestion": "What should I do next?",
  "family.dashboard.attentionTitle": "Devices to look at",
  "family.dashboard.attentionBody":
    "These devices have findings from the last scan.",
  "family.dashboard.attentionEmpty":
    "No devices need attention in this scan.",
  "family.dashboard.findingCountOne": "1 finding",
  "family.dashboard.findingCountOther": "{count} findings",
  "family.dashboard.viewDevice": "View device",
  "family.dashboard.nextStepTitle": "Recommended next step",
  "family.dashboard.nextStepEmpty":
    "The last scan did not return a recommended action.",
  "family.dashboard.startMission": "Start a learning mission",
  "family.dashboard.devicesTitle": "Your devices",
  "family.dashboard.devicesBody":
    "The last scan found {count} devices.",
  "family.dashboard.devicesRisk":
    "{count} marked as needing attention by the scan.",
  "family.dashboard.devicesRiskUnavailable":
    "This scan did not classify device risk.",
  "family.dashboard.zonesTitle": "Adventure zones",
  "family.dashboard.zonesBody":
    "Learn how to protect your home, one mission at a time.",
  "family.dashboard.viewZones": "Explore all zones",
  "family.dashboard.missionsTitle": "Learning missions from this scan",
  "family.dashboard.missionsBody":
    "These missions use real findings from the last scan. They explain what it means and what the scan recommends.",
  "family.dashboard.missionsEmpty":
    "The last scan did not return security findings. The zones are still open for practice.",
  "family.dashboard.viewAllMissions": "See all missions",
  "family.dashboard.alertsTitle": "Important alerts",
  "family.dashboard.alertsEmpty": "No important alerts right now.",
  "family.dashboard.viewAlerts": "Open notification center",
  "family.dashboard.academyTitle": "Kids Academy",
  "family.dashboard.academyBody":
    "Explore three learning worlds with CyberBot.",
  "family.dashboard.academyOpen": "Open Academy",
  "family.dashboard.seniorTitle": "Simple view",
  "family.dashboard.seniorBody":
    "Larger text, fewer steps, and clear guidance.",
  "family.dashboard.seniorOpen": "Open Senior Mode",
  "family.dashboard.progressTitle": "Learning progress",
  "family.dashboard.progressBody":
    "XP shows learning only. It is separate from the network safety score.",
  "family.dashboard.xpTotal": "{xp} XP",
  "family.dashboard.completedCountOne": "1 mission completed",
  "family.dashboard.completedCountOther": "{count} missions completed",
  "family.dashboard.progressNote":
    "Progress is stored in this browser and is not sent to the backend.",
  "family.dashboard.refresh": "Refresh",
  "family.dashboard.scanInfo": "Scan from {time}",
  "family.dashboard.findingSeverity": "Severity",

  "zones.routerCastle.title": "Router Castle",
  "zones.routerCastle.subtitle": "Guard the gateway to your home network.",
  "zones.routerCastle.topicRouter": "Router security",
  "zones.routerCastle.topicWifi": "Wi-Fi passwords",
  "zones.routerCastle.topicFirmware": "Firmware updates",
  "zones.routerCastle.topicConfiguration": "Network configuration",
  "zones.laptopLab.title": "Laptop Lab",
  "zones.laptopLab.subtitle": "Keep computers safe and up to date.",
  "zones.laptopLab.topicUpdates": "Software updates",
  "zones.laptopLab.topicServices": "Exposed services",
  "zones.laptopLab.topicConfiguration": "Unsafe configurations",
  "zones.laptopLab.topicProtection": "Basic device protection",
  "zones.smartHomeIsland.title": "Smart Home Island",
  "zones.smartHomeIsland.subtitle":
    "Look after cameras, TVs and other smart devices.",
  "zones.smartHomeIsland.topicCameras": "Smart cameras",
  "zones.smartHomeIsland.topicTvs": "Smart TVs",
  "zones.smartHomeIsland.topicIot": "IoT security",
  "zones.smartHomeIsland.topicConfiguration": "Device configuration",
  "zones.open": "Explore zone",
  "zones.backToAcademy": "Back to Academy",
  "zones.backToDashboard": "Back to Family Dashboard",
  "zones.missionsTitle": "Missions in this zone",
  "zones.missionsBody": "Missions are based on findings from {scan}.",
  "zones.emptyTitle": "No missions here yet",
  "zones.emptyBody":
    "The last scan did not find anything in this zone. You can still read the topics and come back after a new scan.",
  "zones.missionCountOne": "1 mission",
  "zones.missionCountOther": "{count} missions",
  "zones.loading": "Loading missions…",
  "zones.errorTitle": "We couldn't load the missions",
  "zones.errorBody":
    "The scan data could not be loaded. Please try again.",
  "zones.retry": "Try again",
  "zones.genericTitle": "Other practice missions",
  "zones.genericBody":
    "These findings could not be matched to a zone safely, so they use a general learning mission.",
  "zones.completedNote": "Completed missions stay completed in this browser.",

  "mission.eyebrow": "Learning mission",
  "mission.learningOnly": "Learning only",
  "mission.backToZone": "Back to zone",
  "mission.backToDashboard": "Back to dashboard",
  "mission.titleFallback": "Security mission",
  "mission.findingTitle": "What the scan found",
  "mission.explanationTitle": "What this means",
  "mission.recommendationTitle": "What the scan recommends",
  "mission.noRecommendation":
    "The scan did not return a recommendation for this finding.",
  "mission.stepsTitle": "Educational steps",
  "mission.stepsBackendNote":
    "These steps come from CyberQuest's finding guidance.",
  "mission.stepsFallbackNote":
    "The backend did not provide step-by-step guidance for this finding. These learning steps use the scan's recommendation and do not add technical fixes.",
  "mission.genericStepUnderstand":
    "Read the explanation with an adult and make sure you understand it.",
  "mission.genericStepRecommendation":
    "Follow this recommendation with an adult: {recommendation}",
  "mission.genericStepVerify":
    "Run a new scan later to check whether the finding is gone.",
  "mission.start": "Start mission",
  "mission.startTitle": "Ready to learn?",
  "mission.startBody":
    "You will read the steps and mark them as you go. Completing this mission records learning only.",
  "mission.stepCheckbox": "I read and understood this step",
  "mission.stepProgress": "{done} of {total} steps marked",
  "mission.complete": "Complete mission",
  "mission.completedTitle": "Mission completed",
  "mission.completedBody":
    "You finished the learning steps. Your network safety score did not change, and the finding stays in the scan until a new scan verifies it.",
  "mission.xpEarned": "+{xp} XP earned",
  "mission.xpAlready":
    "This mission was already completed, so no extra XP is awarded.",
  "mission.practiceNoXp":
    "Practice mission — no XP for this finding.",
  "mission.severity": "Severity",
  "mission.device": "Device",
  "mission.zone": "Zone",
  "mission.genericZone": "General mission",
  "mission.scan": "Scan",
  "mission.completedBadge": "Completed",
  "mission.notStartedBadge": "Not started",
  "mission.notFoundTitle": "Mission not found",
  "mission.notFoundBody":
    "This mission is not in the selected scan. It may have been replaced by a newer scan.",
  "mission.incompleteScan":
    "This scan is not complete yet, so missions are not available.",
  "mission.scoreNote": "Missions never change the security score.",
  "mission.learningNote":
    "This mission records learning only. It does not fix the finding or change the security score.",
  "mission.stepsAria": "Learning steps",
  "mission.completionProgress": "Mission completion progress",
  "mission.cardStart": "Open mission",
  "mission.cardReview": "Review mission",
  "mission.cardXp": "+{xp} XP",
  "mission.cardPractice": "Practice",
  "mission.cardNoDevice": "Device not provided",

  "academy.zonesTitle": "Choose your adventure",
  "academy.zonesSubtitle":
    "Three worlds, each with missions from your latest scan.",
  "academy.zonesBody":
    "Missions connect to real findings. Finishing one records learning — it does not fix the device or change the score.",
  "academy.xpLabel": "Learning XP",
  "academy.xpEarned": "{xp} XP earned in this browser",
  "academy.missionsAvailable": "{count} missions from the last scan",
  "academy.openZone": "Enter zone",
  "academy.noScanTitle": "No scan yet",
  "academy.noScanBody":
    "Run a scan to unlock missions in the adventure zones.",
  "academy.companyMission": "General mission",
  "academy.missionDone": "Completed",
  "academy.missionTodo": "Not started",
  "academy.localProgressNote":
    "XP is saved only in this browser. It is separate from the network safety score.",
  "academy.zonesEmpty": "No missions yet",
  "academy.completedMissionsOne": "1 mission completed",
  "academy.completedMissionsOther": "{count} missions completed",
  "academy.welcomeGreeting":
    "Welcome back, explorer! Pick a zone, finish a mission and watch your learning level grow.",
  "academy.levelLabel": "Level {level}",
  "academy.xpTotal": "{xp} XP total",
  "academy.progressToNext": "{current} / {required} XP to Level {next}",
  "academy.levelRule": "Every 100 XP raises your learning level.",
  "academy.continueLearning": "Continue learning",
  "academy.chooseMission": "Choose a mission",
  "academy.playGame": "Play",
  "academy.continueGame": "Continue",
  "academy.xpReward": "+{xp} XP",
  "academy.awarenessTitle": "Phishing Awareness",
  "academy.awarenessDescription":
    "Read four fictional messages, learn the warning signs and get an awareness score. This is not an XP game.",
  "academy.awarenessBadge": "Awareness score",
  "academy.awarenessCta": "Start assessment",
  "academy.gamesNote":
    "Only finished games can be played. Games marked Coming Soon open a preview and do not award XP yet.",
  "academy.achievementUnlocked": "Unlocked",
  "academy.achievementLocked": "Locked",
  "academy.achievementProgress": "{current} / {target}",
  "academy.progressTitle": "Your progress",
  "academy.activitiesCompletedOne": "1 learning activity completed",
  "academy.activitiesCompletedOther":
    "{count} learning activities completed",
  "academy.lastCompleted": "Last completed: {time}",
  "academy.noCompletedYet":
    "Complete a mission in any zone to start your progress.",
  "academy.noPersonalData":
    "No account is needed. No name or personal details are collected.",

  "achievements.firstMission.title": "First Mission",
  "achievements.firstMission.description":
    "Complete your first learning mission.",
  "achievements.threeActivities.title": "Three Adventures",
  "achievements.threeActivities.description":
    "Complete three learning activities.",
  "achievements.zoneExplorer.title": "Zone Explorer",
  "achievements.zoneExplorer.description":
    "Complete a mission in Router Castle, Laptop Lab and Smart Home Island.",
  "achievements.firstQuiz.title": "Quiz Rookie",
  "achievements.firstQuiz.description":
    "Finish a quiz when quizzes become available.",

  "mission.cyberBotIntro":
    "Hi! I'll guide you. Read each step with an adult and tick it when you understand it.",
  "mission.cyberBotPraise":
    "Great work! You finished a learning mission. Your network score is unchanged — this is learning progress only.",
  "mission.levelUpTitle": "New level!",
  "mission.levelUpBody": "You reached Level {level}.",
  "mission.newAchievementsTitle": "New achievements",

  "academy.difficulty.beginner": "Beginner",
  "achievements.firstGame.title": "First Case",
  "achievements.firstGame.description":
    "Finish a Kids Academy mini-game.",

  "phishing.eyebrow": "Kids Academy game",
  "phishing.title": "Phishing Detective",
  "phishing.subtitle":
    "Read fictional messages and decide: safe or suspicious?",
  "phishing.backToAcademy": "Back to Kids Academy",
  "phishing.intro.title": "Become a phishing detective",
  "phishing.intro.body":
    "Scammers use prizes, urgency and links to trick people. Read each message and look for clues before you choose.",
  "phishing.intro.howTitle": "How to play",
  "phishing.intro.how.1": "Read the sender, subject and message carefully.",
  "phishing.intro.how.2": "Choose Safe or Suspicious.",
  "phishing.intro.how.3": "Read the clues and learn from every answer.",
  "phishing.intro.fiction":
    "Every message, person and address in this game is fictional. Never enter real passwords or codes, and never open links from unexpected messages.",
  "phishing.start": "Start game",
  "phishing.replayNote":
    "You already finished this game. Replays are for practice and do not award more XP.",
  "phishing.round": "Message {current} of {total}",
  "phishing.progressLabel": "Game progress",
  "phishing.question": "Is this message safe or suspicious?",
  "phishing.safe": "Safe",
  "phishing.safeHint": "No warning signs",
  "phishing.suspicious": "Suspicious",
  "phishing.suspiciousHint": "Something looks wrong",
  "phishing.format.sms": "SMS",
  "phishing.format.chat": "Chat",
  "phishing.format.email": "Email",
  "phishing.from": "From",
  "phishing.subject": "Subject",
  "phishing.feedback.correctTitle": "Great detective work!",
  "phishing.feedback.correctBody": "You spotted the warning signs.",
  "phishing.feedback.incorrectTitle": "Not quite!",
  "phishing.feedback.incorrectBody":
    "This message is {answer}. Look at the clues below.",
  "phishing.feedback.yourAnswer": "Your answer: {answer}",
  "phishing.feedback.correctAnswer": "Correct answer: {answer}",
  "phishing.feedback.cluesTitle": "Phishing clues",
  "phishing.feedback.cyberBotCorrect":
    "I saw that too! You checked the sender and the request before choosing.",
  "phishing.feedback.cyberBotIncorrect":
    "That was a tricky one. Let's look at the clues together.",
  "phishing.next": "Next message",
  "phishing.seeResults": "See results",
  "phishing.exitNote": "Leaving before the end does not earn XP.",
  "phishing.results.title": "Case closed!",
  "phishing.results.subtitle":
    "Here is how you did as a phishing detective.",
  "phishing.results.correct": "Correct answers",
  "phishing.results.score": "{correct} of {total}",
  "phishing.results.accuracy": "Accuracy",
  "phishing.results.xpEarned": "+{xp} XP earned",
  "phishing.results.xpNone":
    "No extra XP — this game was already completed.",
  "phishing.results.perfect":
    "Perfect score! You are a true phishing detective.",
  "phishing.results.good":
    "Nice work! You spotted most of the tricks.",
  "phishing.results.practice":
    "Every detective keeps learning. Read the clues and try again.",
  "phishing.results.summaryTitle": "Detective tips",
  "phishing.results.summaryBody":
    "Check the sender, watch for urgency, be careful with links, and never share passwords or verification codes.",
  "phishing.playAgain": "Play again",
  "phishing.cyberBotResults":
    "Great practice! Spotting these signs helps keep your family safer.",
  "phishing.results.xpNote":
    "XP is learning progress only and never changes your network security score.",

  "achievements.passwordHero.title": "Password Hero",
  "achievements.passwordHero.description":
    "Finish the Password Hero mini-game.",

  "password.eyebrow": "Kids Academy game",
  "password.title": "Password Hero",
  "password.subtitle":
    "Choose the strongest option and learn how passphrases work.",
  "password.backToAcademy": "Back to Kids Academy",
  "password.intro.title": "Become a password hero",
  "password.intro.body":
    "CyberBot needs your help. Choose the strongest option in each challenge and learn how to build a long, unique passphrase.",
  "password.intro.howTitle": "How to play",
  "password.intro.how.1": "Read the options carefully.",
  "password.intro.how.2": "Choose the strongest one.",
  "password.intro.how.3": "Read the explanation after every answer.",
  "password.intro.demoNote":
    "These passwords and passphrases are fictional examples for the game. Never use them for a real account, never share a real password, and never type a real password into a game.",
  "password.start": "Start game",
  "password.replayNote":
    "You already finished this game. Replays are for practice and do not award more XP.",
  "password.challenge": "Challenge {current} of {total}",
  "password.progressLabel": "Game progress",
  "password.topicLabel": "Learning topic",
  "password.feedback.correctTitle": "Great choice!",
  "password.feedback.correctBody": "You spotted the stronger option.",
  "password.feedback.incorrectTitle": "Good try!",
  "password.feedback.incorrectBody":
    "The strongest option is shown below. Let's see why.",
  "password.feedback.strongest": "Strongest option",
  "password.feedback.yourChoice": "Your choice: {choice}",
  "password.feedback.cyberBotCorrect":
    "Nice work! Long and unique is a strong start.",
  "password.feedback.cyberBotIncorrect":
    "No worries — every hero keeps learning. Let's look at the explanation.",
  "password.next": "Next challenge",
  "password.seeResults": "See results",
  "password.exitNote": "Leaving before the end does not earn XP.",
  "password.results.title": "Hero training complete!",
  "password.results.subtitle":
    "Here is how you did in Password Hero.",
  "password.results.correct": "Correct answers",
  "password.results.score": "{correct} of {total}",
  "password.results.accuracy": "Accuracy",
  "password.results.xpEarned": "+{xp} XP earned",
  "password.results.xpNone":
    "No extra XP — this game was already completed.",
  "password.results.perfect":
    "Perfect score! You are a password hero.",
  "password.results.good":
    "Great job! You recognized most of the stronger options.",
  "password.results.practice":
    "Every hero keeps practicing. Read the tips and try again.",
  "password.results.summaryTitle": "Hero tips",
  "password.results.summaryBody":
    "Choose long, unique passphrases made of unrelated words. Avoid names, common words and simple patterns, and never reuse a password.",
  "password.results.xpNote":
    "XP is learning progress only and never changes your network security score.",
  "password.playAgain": "Play again",
  "password.cyberBotResults":
    "Great training! A long, unique passphrase is a strong habit.",

  "senior.home.title": "What would you like help with?",
  "senior.home.subtitle": "Choose one of the three options below.",
  "senior.home.action.message.title": "I received a suspicious message",
  "senior.home.action.message.description":
    "Check a suspicious message safely. It stays on this device.",
  "senior.message.pageSubtitle":
    "This tool is not ready yet. When it is available, it will explain how to check a message safely.",
  "senior.home.action.network.title": "Is my network safe?",
  "senior.home.action.network.description":
    "See a simple summary of your home network.",
  "senior.home.action.learn.title": "Learn how to stay safe online",
  "senior.home.action.learn.description":
    "Practice realistic scam situations at your own pace.",
  "senior.page.backHome": "Back to Senior Home",
  "senior.network.pageSubtitle":
    "A simple look at your home network.",
  "senior.network.simpleSafe": "Your network looks safe.",
  "senior.network.simpleAttention":
    "Your network needs a little attention.",
  "senior.network.simpleCritical":
    "Your network needs help soon.",
  "senior.network.statusUnavailable":
    "The scan did not give a safety rating.",
  "senior.network.heading": "Your home network",
  "senior.network.safetyScore":
    "Safety score: {score} out of 100",
  "senior.network.scanTime": "Last check: {time}",
  "senior.network.devicesLabel": "Devices",
  "senior.network.problemsLabel": "Problems found",
  "senior.network.devicesFoundOne": "1 device found",
  "senior.network.devicesFoundOther": "{count} devices found",
  "senior.network.problemsFoundOne": "1 security problem found",
  "senior.network.problemsFoundOther":
    "{count} security problems found",
  "senior.network.devicesAttentionOne":
    "1 device may need a check.",
  "senior.network.devicesAttentionOther":
    "{count} devices may need a check.",
  "senior.network.recommendedTitle": "What we recommend",
  "senior.network.noAction":
    "There is no specific problem to fix right now.",
  "senior.network.seeWhatToDo": "See what I should do",
  "senior.network.checkAgain": "Check my network again",
  "senior.network.simpleNote":
    "This summary uses your latest network check. It does not show technical addresses.",
  "senior.network.runningTitle":
    "Your network check is still running",
  "senior.network.failedTitle":
    "Your network check did not finish",
  "senior.message.comingSoonTitle":
    "The message checker is not available yet",
  "senior.learn.title":
    "Simple lessons for staying safe online",
  "senior.learn.subtitle":
    "Practice realistic situations and choose the safest response.",
  "senior.learn.tip": "Tip {number}",
  "senior.learn.moreComing": "More lessons are coming soon.",
  "senior.guide.title": "Let's improve your network safety",
  "senior.guide.problemTitle": "The problem",
  "senior.guide.problemFallback": "A security problem",
  "senior.guide.deviceType": "This is your {type}.",
  "senior.guide.stepProgress": "Step {current} of {total}",
  "senior.guide.progressLabel": "Guide progress",
  "senior.guide.back": "Back",
  "senior.guide.next": "Next step",
  "senior.guide.finish": "Finish",
  "senior.guide.exit": "Exit guide",
  "senior.guide.sourceBackend":
    "These steps come from CyberQuest's guidance for this problem.",
  "senior.guide.sourceScan":
    "The scan provided this recommendation. You may need help from someone who knows this device.",
  "senior.guide.noSteps":
    "The scan did not provide a step-by-step guide for this problem.",
  "senior.guide.doneTitle":
    "You have finished reading the recommended steps.",
  "senior.guide.doneBody":
    "Run another scan to check whether the problem is still present.",
  "senior.guide.rescan": "Check my network again",
  "senior.guide.backOverview": "Back to network overview",
  "senior.guide.notFoundTitle": "We could not find that problem",
  "senior.guide.notFoundBody":
    "The problem is not in the selected scan. Return to the network summary and try again.",

  "phishingCheck.subtitle":
    "Paste a suspicious message below. It is checked on this device and is not sent anywhere.",
  "phishingCheck.instructionsTitle": "How to check a message",
  "phishingCheck.instructions":
    "Paste the whole message, then choose Check message. Do not add your password or private details.",
  "phishingCheck.label": "Message to check",
  "phishingCheck.placeholder": "Paste the suspicious message here.",
  "phishingCheck.counter": "{count} / {max} characters",
  "phishingCheck.hint":
    "The message is checked only in this browser. It is not sent, saved or logged.",
  "phishingCheck.check": "Check message",
  "phishingCheck.clear": "Clear message",
  "phishingCheck.examplesTitle": "Examples you can try",
  "phishingCheck.examplesNote":
    "These messages are made up for practice. Do not use a real message.",
  "phishingCheck.example.badge": "Example",
  "phishingCheck.example.bank.label": "Bank message",
  "phishingCheck.example.bank.text":
    "URGENT: Your bank account will be blocked today. Verify your account now at bank-verify.example and confirm your password and the SMS code. Act now.",
  "phishingCheck.example.parcel.label": "Parcel message",
  "phishingCheck.example.parcel.text":
    "Your parcel could not be delivered. Pay a 3 lei delivery fee within 2 hours at delivery-pay.example to receive it.",
  "phishingCheck.example.prize.label": "Prize message",
  "phishingCheck.example.prize.text":
    "Congratulations! You have won a 500 lei gift card. Claim your prize now at prize.example/claim, pay a 10 lei fee and send your card number to receive it.",
  "phishingCheck.error.empty": "Enter or paste a message to check.",
  "phishingCheck.truncated":
    "This message is very long. Only the first 5,000 characters were checked.",
  "phishingCheck.privacy":
    "The message stays on this device. It is not sent to a server, saved or logged.",
  "phishingCheck.resultsHeading": "What we noticed",
  "phishingCheck.count": "Warning signs found: {count}",
  "phishingCheck.assessment.several": "Several warning signs detected",
  "phishingCheck.assessment.some": "Some warning signs detected",
  "phishingCheck.assessment.none": "No obvious warning signs detected",
  "phishingCheck.disclaimer":
    "No checker can guarantee that a message is safe. If anything feels wrong, check with the organization using a phone number or website you already know.",
  "phishingCheck.findingsTitle": "Warning signs",
  "phishingCheck.findingsEmpty":
    "We did not find the warning signs this checker looks for. That does not mean the message is safe.",
  "phishingCheck.evidenceLabel": "Text noticed",
  "phishingCheck.linkNotOpened":
    "Link-like text was found but not opened.",
  "phishingCheck.recommendationsTitle": "What should you do?",
  "phishingCheck.rec.doNotClick":
    "Do not click links in this message.",
  "phishingCheck.rec.doNotShare":
    "Do not share passwords, PINs or verification codes.",
  "phishingCheck.rec.doNotSendMoney":
    "Do not send money or gift cards based only on this message.",
  "phishingCheck.rec.slowDown":
    "Slow down. Urgent messages are a common trick.",
  "phishingCheck.rec.verifyOfficial":
    "Check the request using the organization's official website or a phone number you already know.",
  "phishingCheck.rec.askTrusted":
    "Ask someone you trust for help if you are unsure.",
  "phishingCheck.rec.noGuarantee":
    "No checker can promise that a message is safe. If anything feels wrong, do not reply or click.",
  "phishingCheck.rule.urgency.title":
    "It asks you to act urgently",
  "phishingCheck.rule.urgency.explanation":
    "Scammers use short deadlines and fear to stop you thinking carefully.",
  "phishingCheck.rule.sensitiveInfo.title":
    "It asks for private information",
  "phishingCheck.rule.sensitiveInfo.explanation":
    "A real organization will not ask for your password, PIN or verification code by message.",
  "phishingCheck.rule.links.title": "It contains a link",
  "phishingCheck.rule.links.explanation":
    "Links can lead to a fake website. We found link-like text but did not open it. A link alone does not prove a message is fake.",
  "phishingCheck.rule.financial.title":
    "It asks for money or payment",
  "phishingCheck.rule.financial.explanation":
    "Unexpected fees or money requests are common in scams.",
  "phishingCheck.rule.reward.title": "It offers a surprising prize",
  "phishingCheck.rule.reward.explanation":
    "Unexpected prizes are often used to get money or private details.",

  "antiScam.category.banking": "Banking",
  "antiScam.category.parcel": "Parcel delivery",
  "antiScam.category.prize": "Prize or lottery",
  "antiScam.category.family": "Family impersonation",
  "antiScam.introTitle": "Practice spotting a scam",
  "antiScam.introBody":
    "Read a short fictional situation, choose the safest response, and see practical advice.",
  "antiScam.instructions1": "Take your time. Read the whole situation.",
  "antiScam.instructions2": "Choose the response that feels safest.",
  "antiScam.instructions3":
    "Read the explanation and advice after each choice.",
  "antiScam.fictionalNote":
    "All situations, people and organizations here are fictional. Do not enter real personal details.",
  "antiScam.start": "Start learning",
  "antiScam.progress": "Scenario {current} of {total}",
  "antiScam.progressLabel": "Learning progress",
  "antiScam.situationLabel": "Situation",
  "antiScam.answerHint": "Choose one response.",
  "antiScam.feedback.correctTitle":
    "That is the safest response.",
  "antiScam.feedback.incorrectTitle":
    "That choice could be risky.",
  "antiScam.feedback.yourChoice": "You chose: {answer}",
  "antiScam.feedback.correctChoice": "Safest response: {answer}",
  "antiScam.explanationTitle": "Why this matters",
  "antiScam.adviceTitle": "What to do",
  "antiScam.next": "Next scenario",
  "antiScam.seeRecap": "See recap",
  "antiScam.recapTitle": "Practice complete",
  "antiScam.recapSubtitle":
    "You finished all the situations. These ideas can help, but no one can guarantee that every scam will be caught.",
  "antiScam.recapCount":
    "{correct} of {total} answers chose the safest response.",
  "antiScam.principlesTitle": "Five ideas to remember",
  "antiScam.principle1":
    "Do not rush when someone demands immediate action.",
  "antiScam.principle2":
    "Never share passwords, PINs or verification codes.",
  "antiScam.principle3":
    "Do not send money based only on an unexpected message.",
  "antiScam.principle4":
    "Check requests through official or previously trusted contacts.",
  "antiScam.principle5":
    "Ask a trusted person for help if you are unsure.",
  "antiScam.practiceAgain": "Practice again",
  "antiScam.backHome": "Back to Senior Home",

  "logsEmail.title": "Logs & Email Analysis",
  "logsEmail.subtitle":
    "Inspect a suspicious .eml file with the local backend analyzer. System log analysis is not available in the current API.",
  "logsEmail.badges.emailAvailable": "EML analysis available",
  "logsEmail.badges.logsUnavailable": "Log analysis unavailable",
  "logsEmail.tabs.logs": "System Logs",
  "logsEmail.tabs.email": "Email Analysis",
  "logsEmail.tabs.aria": "Analysis sections",
  "logsEmail.logs.title": "System log analysis is not available",
  "logsEmail.logs.body":
    "The current backend contract documents no Windows or Linux log-analysis endpoint. CyberQuest will not upload, parse, or invent log results.",
  "logsEmail.logs.point1":
    "Only POST /api/eml/analyze is documented for file analysis.",
  "logsEmail.logs.point2":
    "No log file is read, uploaded, or interpreted on this page.",
  "logsEmail.logs.point3":
    "This section will remain unavailable until an endpoint is documented in docs/api.md.",
  "logsEmail.logs.openEmail": "Open email analysis",
  "logsEmail.email.panelTitle": "Suspicious email analysis",
  "logsEmail.email.panelSubtitle":
    "Upload a saved .eml file. The backend returns indicators and limitations, not a verdict.",
  "logsEmail.email.dropTitle": "Drop a .eml file here",
  "logsEmail.email.dropHint": "Saved email message · maximum {size}",
  "logsEmail.email.choose": "Choose .eml file",
  "logsEmail.email.remove": "Remove selected file",
  "logsEmail.email.fileError.invalidType":
    "Choose a file saved with the .eml extension.",
  "logsEmail.email.fileError.empty": "The selected file is empty.",
  "logsEmail.email.fileError.tooLarge":
    "The file is larger than the 1 MB limit for email analysis.",
  "logsEmail.email.fileError.invalidContent":
    "The backend could not read this file as an email. Save the message from your email app as an .eml file.",
  "logsEmail.email.fileError.required":
    "Choose an .eml file (a saved email).",
  "logsEmail.email.analyze": "Analyze email",
  "logsEmail.email.analyzing": "Analyzing…",
  "logsEmail.email.analyzingStatus":
    "Sending the file to the local backend analyzer.",
  "logsEmail.email.analyzeAnother": "Analyze another file",
  "logsEmail.email.errorTitle": "The email could not be analyzed",
  "logsEmail.email.errorBody":
    "The analysis request failed. The file was not interpreted on this page.",
  "logsEmail.email.privacyNote":
    "The file is sent only to the local CyberQuest backend. This page does not render the email body or HTML, open links, or execute attachments.",
  "logsEmail.email.noResultTitle": "No analysis yet",
  "logsEmail.email.noResultBody":
    "Choose a .eml file and run the analysis. Backend-returned fields will appear here.",
  "logsEmail.email.disclaimerTitle": "Review indicators in context",
  "logsEmail.email.disclaimerBody":
    "Detected indicators are not proof of compromise. Results should be reviewed in context.",
  "logsEmail.email.partialTitle": "Partial analysis response",
  "logsEmail.email.partialBody":
    "Some documented sections were missing from the response. Missing fields are shown as not provided and are not inferred.",
  "logsEmail.email.resultsKicker": "Backend EML analysis",
  "logsEmail.email.resultsTitle": "Email analysis results",
  "logsEmail.email.resultsSummary":
    "Indicators returned by the backend: {count}",
  "logsEmail.email.thresholdStatus":
    "{count} indicators are at or above your local {threshold} threshold.",
  "logsEmail.email.thresholdNone":
    "No indicators are at or above your local {threshold} threshold.",
  "logsEmail.email.cluesTitle": "Indicators",
  "logsEmail.email.cluesSubtitle":
    "Backend-provided clues, shown as inert text in the order returned.",
  "logsEmail.email.resultsCount": "{count} of {total} indicators",
  "logsEmail.email.filterStrength": "Strength",
  "logsEmail.email.allStrengths": "All strengths",
  "logsEmail.email.filterSearch": "Search",
  "logsEmail.email.searchPlaceholder": "Code, evidence or explanation",
  "logsEmail.email.noMatches": "No indicators match these filters.",
  "logsEmail.email.strength.high": "High",
  "logsEmail.email.strength.medium": "Medium",
  "logsEmail.email.strength.low": "Low",
  "logsEmail.email.aboveThreshold": "At or above local threshold",
  "logsEmail.email.noCluesTitle":
    "No indicators identified by this analysis",
  "logsEmail.email.noCluesBody":
    "The absence of a clue does not mean the message is safe. Review the limitations below and verify unexpected messages through another channel.",
  "logsEmail.email.headersTitle": "Email headers",
  "logsEmail.email.from": "From",
  "logsEmail.email.replyTo": "Reply-To",
  "logsEmail.email.returnPath": "Return-Path",
  "logsEmail.email.subject": "Subject",
  "logsEmail.email.date": "Date",
  "logsEmail.email.receivedHops": "Received hops",
  "logsEmail.email.authTitle": "Authentication header claims",
  "logsEmail.email.authNote":
    "These are values written in the message headers. CyberQuest does not perform DNS or signature verification.",
  "logsEmail.email.linksTitle": "Detected links",
  "logsEmail.email.linksNote":
    "Shown as inert, defanged text. No link was opened or made clickable.",
  "logsEmail.email.displayDomain": "Display text",
  "logsEmail.email.mismatch": "Mismatch",
  "logsEmail.email.noLinks": "No links were returned.",
  "logsEmail.email.attachmentsTitle": "Attachments",
  "logsEmail.email.attachmentsNote":
    "Attachments were not opened, decoded, downloaded or executed.",
  "logsEmail.email.noAttachments": "No attachments were returned.",
  "logsEmail.email.limitationsTitle": "Analysis limitations",
  "logsEmail.email.limitationsUnavailable":
    "The backend did not return limitation text for this analysis.",
  "logsEmail.threshold.title": "Notification threshold (local)",
  "logsEmail.threshold.description":
    "Choose which backend indicator strengths this page highlights as important.",
  "logsEmail.threshold.label": "Highlight indicators at or above",
  "logsEmail.threshold.openNotifications": "Open Notification Center",
  "logsEmail.threshold.localNote":
    "This is a local page highlight only. It does not create server-side alerts, email or push notifications. The existing Notification Center continues to show backend notifications.",

  "phishingAwareness.title": "Phishing Trap",
  "phishingAwareness.subtitleFamily":
    "Read four fictional messages, choose the safest response, and get your own phishing awareness score.",
  "phishingAwareness.subtitleEnterprise":
    "A short phishing-awareness assessment using fictional messages. It is independent of network security scoring.",
  "phishingAwareness.backToAcademy": "Back to Kids Academy",
  "phishingAwareness.backToDashboard": "Back to dashboard",
  "phishingAwareness.progress": "Scenario {current} of {total}",
  "phishingAwareness.progressLabel": "Assessment progress",
  "phishingAwareness.intro.badge": "Awareness assessment",
  "phishingAwareness.intro.lastScore": "Previous score: {score}%",
  "phishingAwareness.intro.title": "Can you spot the trap?",
  "phishingAwareness.intro.body":
    "Phishing messages often use urgency, fear or a reward to make you act before you check. This short assessment shows four common traps and the safer response.",
  "phishingAwareness.intro.howTitle": "How it works",
  "phishingAwareness.intro.how1":
    "Read the fictional message and check the sender.",
  "phishingAwareness.intro.how2":
    "Choose the response you would actually use.",
  "phishingAwareness.intro.how3":
    "See the warning signs and practical advice immediately.",
  "phishingAwareness.intro.fiction":
    "Every message, sender and organization is fictional. Do not send real personal information or visit any address mentioned here.",
  "phishingAwareness.intro.separation":
    "This assessment is separate from your Network Security Score and does not change it. It does not award Kids Academy XP.",
  "phishingAwareness.intro.statScenarios": "fictional scenarios",
  "phishingAwareness.intro.statScale": "awareness score",
  "phishingAwareness.start": "Start assessment",
  "phishingAwareness.senderLabel": "From",
  "phishingAwareness.subjectLabel": "Subject",
  "phishingAwareness.fictionNote":
    "Fictional message. Do not reply or share personal information.",
  "phishingAwareness.answerHint": "Choose the safest response.",
  "phishingAwareness.channel.sms": "SMS",
  "phishingAwareness.channel.chat": "Chat",
  "phishingAwareness.channel.email": "Email",
  "phishingAwareness.category.banking": "Banking scam",
  "phishingAwareness.category.delivery": "Delivery scam",
  "phishingAwareness.category.prize": "Prize scam",
  "phishingAwareness.category.impersonation": "Impersonation scam",
  "phishingAwareness.feedback.correctTitle": "Good catch.",
  "phishingAwareness.feedback.incorrectTitle":
    "That is how a phishing trap works.",
  "phishingAwareness.feedback.yourChoice": "You chose: {answer}",
  "phishingAwareness.feedback.correctChoice":
    "Safest response: {answer}",
  "phishingAwareness.feedback.indicatorsTitle": "Warning signs",
  "phishingAwareness.feedback.recommendationTitle": "What to do instead",
  "phishingAwareness.next": "Next scenario",
  "phishingAwareness.seeResults": "See my awareness score",
  "phishingAwareness.results.scoreLabel": "Phishing awareness",
  "phishingAwareness.results.kicker": "Assessment complete",
  "phishingAwareness.results.title": "Your Phishing Awareness Score",
  "phishingAwareness.results.subtitle":
    "You chose the safest response in {correct} of {total} fictional scenarios.",
  "phishingAwareness.results.formula":
    "{correct} correct ÷ {total} scenarios × 100 = {score}%",
  "phishingAwareness.results.band.start":
    "This is a starting point. Review the warning signs below and try again when you are ready.",
  "phishingAwareness.results.band.developing":
    "You recognised some traps. Review the indicators and repeat the assessment to build confidence.",
  "phishingAwareness.results.band.good":
    "A solid result. Look again at the scenarios you missed and practise spotting the warning signs.",
  "phishingAwareness.results.band.strong":
    "Strong awareness. Keep verifying unexpected messages through official channels you already trust.",
  "phishingAwareness.results.band.perfect":
    "You identified every trap. Stay cautious: no score guarantees protection from phishing.",
  "phishingAwareness.results.separation":
    "The Phishing Awareness Score measures only this assessment. It never changes your Network Security Score or Kids Academy XP.",
  "phishingAwareness.results.notGuarantee":
    "A 100% score does not guarantee protection. Phishing messages change constantly, so keep verifying unexpected requests.",
  "phishingAwareness.results.reviewTitle": "Scenario review",
  "phishingAwareness.results.correct": "Safe response chosen",
  "phishingAwareness.results.incorrect": "Unsafe response chosen",
  "phishingAwareness.restart": "Restart assessment",
} as const;
