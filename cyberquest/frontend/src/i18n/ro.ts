import type { en } from "./en";

type TranslationKey = keyof typeof en;

export const ro: Record<TranslationKey, string> = {
  "app.name": "CyberQuest",
  "nav.management": "Administrare",
  "nav.connectAgent": "Conectează agentul",
  "app.tagline": "Rețele sigure, explicate simplu.",

  "nav.section": "Spațiu de lucru",
  "nav.dashboard": "Panou de control",
  "nav.scan": "Scanare rețea",
  "nav.networkMap": "Harta rețelei",
  "nav.devices": "Dispozitive",
  "nav.findings": "Constatări de securitate",
  "nav.topology": "Topologia rețelei",
  "nav.history": "Istoric scanări",
  "nav.education": "Educație de securitate",
  "nav.settings": "Setări",
  "account.title": "Setările contului",
  "account.subtitle": "Profilul local și preferințele de afișare.",
  "account.menu": "Meniul contului",
  "account.myAccount": "Contul meu",
  "account.editProfile": "Editează profilul",
  "account.darkMode": "Tema întunecată",
  "account.logout": "Deconectare",
  "account.logoutError": "Deconectarea a eșuat. Încearcă din nou.",
  "account.username": "Nume de utilizator",
  "account.email": "Email",
  "account.readOnlyNote":
    "Numele de utilizator, emailul și tipul contului sunt gestionate de serviciul local de conturi. Editarea profilului nu este disponibilă fără un endpoint de profil în backend.",
  "account.preferencesTitle": "Preferințe",
  "account.preferencesBody":
    "Tema și limba sunt salvate în acest browser.",
  "account.theme": "Temă",
  "account.language": "Limbă",
  "account.accountTypeNote":
    "Tipul contului schimbă doar experiența din interfață. Nu acordă roluri sau permisiuni suplimentare în backend.",
  "account.securityTitle": "Securitatea contului",
  "account.securityBody":
    "Parolele sunt salvate ca hash PBKDF2 cu salt. Cookie-ul de sesiune este HttpOnly, iar deconectarea invalidează sesiunea.",
  "nav.soon": "În curând",
  "nav.aria": "Navigare principală",

  "header.menu": "Deschide navigarea",
  "header.mode": "Modul interfeței",
  "header.language": "Limba",
  "header.signOut": "Deconectare",
  "header.signOutError": "Deconectarea a eșuat. Încearcă din nou.",
  "header.familySpace": "Spațiu familie",
  "header.enterpriseSpace": "Operațiuni de securitate",

  "mode.family": "Familie",
  "mode.enterprise": "Companie",
  "lang.ro": "Română",
  "lang.en": "Engleză",

  "page.dashboard": "Panou de control",
  "page.scan": "Scanare rețea",
  "page.devices": "Dispozitive",
  "page.findings": "Constatări de securitate",
  "page.history": "Istoric scanări",
  "page.education": "Educație de securitate",
  "page.settings": "Setări",
  "page.notFound": "Pagină negăsită",

  "common.close": "Închide",
  "common.skipToContent": "Sari la conținutul principal",
  "common.notProvided": "Nefurnizat",
  "common.unknown": "Necunoscut",
  "common.backToDashboard": "Înapoi la panoul de control",
  "common.retry": "Reîncearcă",
  "common.loading": "Se încarcă…",
  "common.errorTitle": "Scanarea nu a putut fi încărcată",
  "common.errorBody": "Datele scanării nu au putut fi citite. Te rugăm să reîncerci.",
  "common.emptyTitle": "Încă nu există date de scanare",
  "common.emptyBody":
    "După finalizarea unei scanări, dispozitivele și constatările vor apărea aici.",

  "comingSoon.badge": "În dezvoltare",
  "comingSoon.title": "În curând",
  "comingSoon.body":
    "Această zonă face parte din planul CyberQuest și va fi livrată într-o poveste viitoare.",
  "comingSoon.hint":
    "Între timp, explorează panoul demo pentru a vedea prezentarea rețelei în ambele moduri.",

  "notFound.title": "Nu am găsit pagina",
  "notFound.body": "Adresa poate fi greșită sau pagina s-a mutat.",

  "overview.title": "Prezentare generală a securității rețelei",
  "overview.subtitleCompleted": "{network} · ultima scanare {time}",
  "overview.subtitleRunning": "{network} · scanare în curs",
  "overview.subtitleFailed": "{network} · scanarea a eșuat",
  "overview.subtitleUnknown": "{network} · starea scanării este indisponibilă",
  "overview.metaDuration": "Durată {seconds}s",
  "overview.metaSubnet": "Subrețea {subnet}",
  "overview.assetsCount": "Active: {count}",
  "overview.findingsCount": "Constatări: {count}",
  "overview.criticalCount": "Critice: {count}",

  "dashboard.network": "Rețea",
  "dashboard.lastScan": "Ultima scanare",
  "dashboard.duration": "Durată",
  "dashboard.subnet": "Subrețea",
  "dashboard.scoreOutOf": "din 100",

  "score.kicker": "Scor de securitate",
  "score.notAvailable": "Încă indisponibil",
  "score.notAvailableShort": "N/A",
  "score.runningBody": "Scorul va apărea când scanarea se încheie.",
  "score.completedUnavailableBody":
    "Motorul de scanare nu a returnat un scor pentru această scanare.",
  "score.failedBody": "Scanarea a eșuat înainte de a furniza un scor.",
  "score.familyExplanation":
    "Scorul provine de la motorul de scanare. Un scor mai mare înseamnă mai puține riscuri raportate.",
  "score.enterpriseExplanation":
    "Raportat de motorul de scanare pe o scară de la 0 la 100. CyberQuest nu calculează această valoare.",
  "score.statusUnavailable": "Stare nefurnizată",

  "risk.kicker": "Nivelul actual de risc",
  "risk.running": "Scanare în curs",
  "risk.runningFamily":
    "Rețeaua ta este analizată. Rezultatele vor apărea când scanarea se încheie.",
  "risk.runningEnterprise":
    "Scanarea rulează. Nu există o evaluare de risc până la returnarea rezultatelor.",
  "risk.failed": "Scanarea a eșuat",
  "risk.failedFamily":
    "Scanarea nu s-a încheiat, așa că nu putem evalua rețeaua acum.",
  "risk.failedEnterprise":
    "Execuția scanării a eșuat. Nu există o clasificare de securitate pentru această rulare.",
  "risk.unavailable": "Nivel de risc indisponibil",
  "risk.unavailableBody":
    "Motorul de scanare nu a returnat suficiente informații pentru a clasifica riscul rețelei.",
  "risk.secureFamily":
    "Nu a fost raportat un risc ridicat. Menține dispozitivele actualizate pentru a păstra acest nivel.",
  "risk.secureEnterprise":
    "Motorul de scanare a clasificat rețeaua ca fiind securizată.",
  "risk.attentionFamily":
    "Unele dispozitive pot fi expuse riscurilor de securitate. Verifică constatările de mai jos.",
  "risk.attentionEnterprise":
    "Postura de securitate necesită atenție. Analizează constatările prioritare.",
  "risk.criticalFamily":
    "Rețeaua ta necesită atenție urgentă. Începe cu primul pas de mai jos.",
  "risk.criticalEnterprise":
    "A fost raportată o clasificare de risc critic. Se recomandă remediere imediată.",
  "risk.familyFooter":
    "Pe baza a {devices} dispozitive și {findings} constatări raportate.",
  "risk.enterpriseFooter":
    "{devices} active · {findings} constatări în scop",
  "risk.safe": "Protejat",
  "risk.attention": "Necesită verificare",
  "risk.highRisk": "Risc ridicat",

  "status.secure": "Securizat",
  "status.attention": "Necesită atenție",
  "status.critical": "Critic",

  "severity.critical": "Critic",
  "severity.high": "Ridicat",
  "severity.medium": "Mediu",
  "severity.low": "Scăzut",
  "severity.info": "Informativ",
  "severity.unknown": "Necunoscut",
  "severity.family.critical": "Urgent",
  "severity.family.high": "Important",
  "severity.family.medium": "De corectat",
  "severity.family.low": "Minor",
  "severity.family.info": "Informativ",

  "device.category.router": "Router",
  "device.category.laptop": "Laptop",
  "device.category.smartphone": "Telefon",
  "device.category.tv": "Televizor inteligent",
  "device.category.camera": "Cameră de securitate",
  "device.category.printer": "Imprimantă",
  "device.category.other": "Dispozitiv",

  "priority.kickerFamily": "Cel mai periculos dispozitiv",
  "priority.kickerEnterprise": "Cel mai periculos activ",
  "priority.familyBody":
    "Acest dispozitiv are o problemă de securitate raportată care ar trebui verificată.",
  "priority.highestSeverity": "Severitate maximă",
  "priority.relatedFinding": "Constatare asociată",
  "priority.hostname": "Nume gazdă",
  "priority.ip": "Adresă IP",
  "priority.type": "Tip de dispozitiv",
  "priority.multiple.title": "Dispozitivul prioritar este indisponibil",
  "priority.multiple.body":
    "Mai multe dispozitive au aceeași severitate maximă raportată ({severity}). Scanarea nu identifică un singur dispozitiv prioritar.",
  "priority.unavailable.title": "Dispozitivul prioritar este indisponibil",
  "priority.unavailable.body":
    "Scanarea nu oferă suficiente informații pentru a identifica un singur dispozitiv cu risc maxim.",

  "action.kickerFamily": "Ce faci primul",
  "action.kickerEnterprise": "Ce remediezi primul",
  "action.recommended": "Acțiune recomandată",
  "action.unavailable.title": "Nu există o acțiune recomandată",
  "action.unavailable.body":
    "Această scanare nu a inclus recomandări de remediere pentru nicio constatare.",
  "action.noAutoNote":
    "CyberQuest nu aplică remedierea automat.",

  "findings.title": "Constatări de securitate",
  "findings.subtitle": "Constatări raportate: {count}",
  "findings.severityBreakdown": "Distribuție pe severitate",
  "findings.empty.title": "Nicio constatare raportată",
  "findings.empty.body":
    "Această scanare nu a raportat nicio constatare de securitate. Acest lucru nu garantează, prin el însuși, că rețeaua este complet sigură.",
  "findings.table.severity": "Severitate",
  "findings.table.finding": "Constatare",
  "findings.table.asset": "Dispozitiv",
  "findings.table.code": "Cod",
  "findings.table.recommendation": "Recomandare",
  "findings.noRecommendation": "Nicio recomandare furnizată",
  "findings.detailsUnavailable": "Detalii nefurnizate",
  "findings.noAsset": "Niciun dispozitiv asociat",

  "findings.page.title": "Constatări de securitate",
  "findings.page.subtitle":
    "Constatări tehnice din {network}, scanat {time}.",
  "findings.page.subtitleEmpty":
    "Constatări tehnice din scanarea selectată.",
  "findings.page.filters": "Filtre",
  "findings.page.results": "{count} din {total} constatări",
  "findings.page.searchLabel": "Căutare",
  "findings.page.searchPlaceholder": "Cod, titlu, IP sau nume gazdă",
  "findings.page.severityFilter": "Severitate",
  "findings.page.deviceFilter": "Dispozitiv",
  "findings.page.codeFilter": "Cod",
  "findings.page.allSeverities": "Toate severitățile",
  "findings.page.allDevices": "Toate dispozitivele",
  "findings.page.allCodes": "Toate codurile",
  "findings.page.reset": "Resetează filtrele",
  "findings.page.selectScan": "Scanare",
  "findings.page.ipColumn": "Adresă IP",
  "findings.page.port": "Port",
  "findings.page.points": "Puncte",
  "findings.page.actions": "Acțiuni",
  "findings.page.viewEvidence": "Vezi dovada",
  "findings.page.viewEvidenceAria": "Vezi dovada pentru {code}",
  "findings.page.openWorkspace": "Deschide constatările",
  "findings.page.sortBy": "Sortează după {column}",
  "findings.page.tableCaption":
    "Constatări de securitate pentru scanarea {id}",
  "findings.page.noResults.title":
    "Nicio constatare nu corespunde filtrelor",
  "findings.page.noResults.body":
    "Ajustează filtrele sau resetează-le pentru a vedea toate constatările din această scanare.",

  "finding.detail.kicker": "Spațiul constatărilor",
  "finding.detail.points": "Puncte",
  "finding.detail.viewScan": "Vezi scanarea",
  "finding.detail.viewTrace": "Trasarea scanării",
  "finding.detail.scanInfo": "Informații despre scanare",
  "finding.detail.scanStatus": "Starea scanării",
  "finding.detail.port": "Port",
  "finding.detail.protocol": "Protocol",
  "finding.detail.evidenceLine": "Linia din XML",
  "finding.detail.scanDate": "Data scanării",
  "finding.detail.scanFile": "Fișierul scanării",
  "finding.detail.scanSource": "Sursa scanării",
  "finding.detail.untrustedFileNote":
    "Numele fișierului este afișat ca text simplu, exact cum l-a raportat backendul.",
  "finding.detail.description": "Descriere",
  "finding.detail.descriptionUnavailable":
    "Nu a fost raportată nicio descriere pentru această constatare.",
  "finding.detail.explanation": "De ce contează",
  "finding.detail.evidence": "Dovadă",
  "finding.detail.evidenceUnavailable":
    "Nu a fost raportat niciun text de dovadă pentru această constatare.",
  "finding.detail.xmlExcerpt": "Fragment XML",
  "finding.detail.xmlPending": "Se încarcă dovada XML înregistrată…",
  "finding.detail.xmlUnavailable":
    "Nu există dovezi XML înregistrate pentru această scanare.",
  "finding.detail.xmlNotLocated":
    "Trasarea înregistrată nu localizează această constatare în XML.",
  "finding.detail.remediation": "Recomandări de remediere de la backend",
  "finding.detail.remediationUnavailable":
    "Backendul nu a furnizat recomandări de remediere pentru această constatare.",
  "finding.detail.steps": "Pașii de remediere",
  "finding.detail.back": "Înapoi la constatări",
  "finding.detail.notFoundTitle": "Constatarea nu a fost găsită",
  "finding.detail.notFoundBody":
    "Această constatare nu există în scanarea selectată.",

  "trace.kicker": "Trasarea scanării",
  "trace.title": "Cum a fost obținut acest rezultat",
  "trace.subtitle":
    "Etapele înregistrate de backend, în ordinea executării. Extinde o etapă pentru detalii.",
  "trace.stageCount": "{count} etape",
  "trace.noDetail":
    "Nu au fost înregistrate detalii pentru această etapă.",
  "trace.unavailable.title": "Trasarea scanării este indisponibilă",
  "trace.unavailable.body":
    "Backendul nu a înregistrat o trasare pentru această scanare. Scanările demonstrative nu includ una.",
  "trace.error.title": "Trasarea scanării nu a putut fi încărcată",
  "trace.error.body":
    "Cererea de trasare a eșuat. Restul datelor scanării nu sunt afectate.",
  "trace.retry": "Reîncearcă trasarea",
  "trace.stage.start": "Scanarea a început",
  "trace.stage.xml_read": "Citirea XML",
  "trace.stage.rules": "Reguli aplicate",
  "trace.stage.score": "Scor calculat",
  "trace.stage.history_compared": "Istoric comparat",
  "trace.stage.report": "Raport salvat",
  "trace.detail.source": "Sursă",
  "trace.detail.file": "Fișier",
  "trace.detail.bytes": "Octeți",
  "trace.detail.hosts": "Gazde",
  "trace.detail.open_ports": "Porturi deschise",
  "trace.detail.rules": "Reguli",
  "trace.detail.findings": "Constatări",
  "trace.detail.codes": "Coduri de constatare",
  "trace.detail.located_in_xml": "Localizate în XML",
  "trace.detail.formula": "Formulă",
  "trace.detail.points": "Puncte",
  "trace.detail.network_score": "Scor de rețea",
  "trace.detail.previous_scan_id": "Scanarea anterioară",
  "trace.detail.score_delta": "Diferența de scor",
  "trace.detail.findings_resolved": "Constatări rezolvate",
  "trace.detail.findings_new": "Constatări noi",
  "trace.detail.devices_new": "Dispozitive noi",
  "trace.detail.stored": "Raport salvat",
  "trace.detail.most_dangerous_ip": "IP prioritar",
  "trace.detail.first_fix_code": "Codul primei remedieri",

  "topology.title": "Topologia rețelei",
  "topology.subtitle":
    "Vedere logică a rețelei {network}, din scanarea din {time}.",
  "topology.subtitleEmpty":
    "Vedere logică a dispozitivelor raportate de această scanare.",
  "topology.selectScan": "Scanare",
  "topology.devices": "{count} dispozitive",
  "topology.canvasLabel":
    "Diagrama topologiei rețelei cu {count} dispozitive",
  "topology.gateway": "Router / poartă",
  "topology.networkNode": "Rețea scanată",
  "topology.networkNote":
    "Nod neutru: backendul nu a identificat un singur router.",
  "topology.viewDetails": "Vezi detalii",
  "topology.viewDetailsAria": "Vezi detaliile pentru {device}",
  "topology.selectDevice": "Evidențiază {device} în topologie",
  "topology.disclaimer.title": "Apartenență logică la rețea",
  "topology.disclaimer.body":
    "Legăturile indică apartenența la rețea, nu traficul observat.",
  "topology.gatewayNote":
    "Poarta este afișată doar când backendul raportează exact un dispozitiv de tip router. Altfel, dispozitivele sunt grupate sub un nod neutru de rețea scanată.",
  "topology.legend.title": "Legendă",
  "topology.legend.subtitle":
    "Cum se citesc topologia, indicatorii de risc și liniile de conexiune.",
  "topology.legend.gatewayNode": "Nod router / poartă",
  "topology.legend.deviceNode": "Dispozitiv descoperit",
  "topology.legend.networkNode": "Nod de rețea scanată",
  "topology.legend.connection": "Legătură logică",
  "topology.legend.connectionBody":
    "Doar apartenență la rețea. Nu implică trafic, fluxuri sau atacuri.",
  "topology.legend.deviceRiskTitle": "Risc de dispozitiv de la backend",
  "topology.legend.severityTitle":
    "Cea mai mare severitate de constatare",
  "topology.legend.unassessedTitle": "Necunoscut / neevaluat",
  "topology.legend.noRisk":
    "Această scanare nu a raportat risc de dispozitiv și nicio constatare pentru aceste dispozitive.",
  "topology.legend.riskNote":
    "Etichetele de risc folosesc riscul de dispozitiv de la backend când există, altfel cea mai mare severitate de constatare pentru dispozitiv. CyberQuest nu calculează un scor de risc.",
  "topology.noDevices.title": "Niciun dispozitiv raportat",
  "topology.noDevices.body":
    "Această scanare finalizată nu a raportat dispozitive, deci nu există topologie de desenat.",
  "topology.risk.unassessed": "Neevaluat",
  "topology.deviceList.title": "Dispozitive în această scanare",
  "topology.deviceList.subtitle":
    "Listă accesibilă cu toate dispozitivele din diagramă. Selectează un dispozitiv pentru a-i evidenția nodul.",
  "topology.deviceList.caption":
    "Dispozitive în topologia rețelei pentru scanarea {id}",
  "topology.deviceList.device": "Dispozitiv",
  "topology.deviceList.ip": "Adresă IP",
  "topology.deviceList.type": "Tip",
  "topology.deviceList.risk": "Indicator de risc",
  "topology.deviceList.actions": "Acțiuni",
  "topology.deviceList.gateway": "Poartă",

  "report.download": "Descarcă raportul",
  "report.downloading": "Se generează PDF-ul…",
  "report.ready": "Raportul a fost descărcat.",
  "report.error": "Raportul nu a putut fi descărcat.",
  "report.unavailable": "Raportul nu este disponibil pentru această scanare.",
  "report.aria": "Descarcă raportul — PDF pentru scanarea {id}",

  "scan.running.title": "Scanare în curs",
  "scan.running.body":
    "Rețeaua ta este analizată. Rezultatele de securitate vor apărea când sunt disponibile.",
  "scan.failed.title": "Scanarea nu s-a finalizat",
  "scan.failed.bodyFamily":
    "Nu am putut finaliza analiza rețelei. Nu există concluzii de securitate pentru această încercare.",
  "scan.failed.bodyEnterprise":
    "Execuția scanării nu s-a finalizat. Nu există o evaluare de securitate pentru această rulare.",
  "scan.failed.errorLabel": "Mesaj de la motor",
  "scan.unknown.title": "Starea scanării este indisponibilă",
  "scan.unknown.body":
    "Scanarea a returnat o stare pe care această interfață nu o recunoaște. Nu sunt afișate concluzii de securitate.",

  "devices.title": "Inventar dispozitive",
  "devices.subtitle": "Dispozitive descoperite în {network}",
  "devices.countLabel": "Dispozitive raportate: {count}",
  "devices.detailsTitle": "Detalii dispozitiv",
  "devices.backToDevices": "Înapoi la dispozitive",
  "devices.col.device": "Dispozitiv",
  "devices.col.ip": "Adresă IP",
  "devices.col.type": "Tip dispozitiv",
  "devices.col.risk": "Nivel de risc",
  "devices.col.mac": "Adresă MAC (mascată)",
  "devices.col.actions": "Acțiuni",
  "devices.viewDetails": "Vezi detalii",
  "devices.sortBy": "Sortează după {column}",
  "devices.riskUnknown": "Nivel de risc nefurnizat",
  "devices.riskUnavailable":
    "Această scanare nu include niveluri de risc pentru dispozitive.",
  "devices.risk.safeFamily": "Pare protejat.",
  "devices.risk.attentionFamily": "Ar merge o verificare.",
  "devices.risk.highRiskFamily": "Necesită atenție acum.",
  "devices.macMaskedNote": "Parțial ascunsă pentru confidențialitate",
  "devices.noDevicesTitle": "Niciun dispozitiv raportat",
  "devices.noDevicesBody":
    "Această scanare s-a încheiat fără a raporta dispozitive. Acest lucru nu este, prin el însuși, un rezultat de securitate curat.",
  "devices.noScansTitle": "Nu există scanări disponibile",
  "devices.noScansBody": "Backendul nu a returnat nicio scanare de afișat.",
  "devices.notFoundTitle": "Dispozitivul nu a fost găsit",
  "devices.notFoundBody":
    "Acest dispozitiv nu face parte din scanarea selectată.",
  "devices.informationTitle": "Informații despre dispozitiv",
  "devices.hostname": "Nume gazdă",
  "devices.hostnameUnknown": "Necunoscut",
  "devices.ip": "Adresă IP",
  "devices.mac": "Adresă MAC (mascată)",
  "devices.type": "Tip dispozitiv",
  "devices.risk": "Nivel de risc",
  "devices.vendor": "Producător",
  "devices.model": "Model",
  "devices.os": "Sistem de operare",
  "devices.lastSeen": "Văzut ultima dată",
  "devices.scan": "Scanare",
  "devices.portsTitle": "Porturi deschise și servicii",
  "devices.portsSubtitle": "Detectate în timpul acestei scanări.",
  "devices.portsEmpty":
    "Nu au fost raportate porturi deschise pentru acest dispozitiv.",
  "devices.col.port": "Port",
  "devices.col.protocol": "Protocol",
  "devices.col.service": "Serviciu",
  "devices.col.version": "Versiune",
  "devices.notDetected": "Nedetectat",
  "devices.findingsTitle": "Constatări pentru acest dispozitiv",
  "devices.findingsSubtitle":
    "Constatări de securitate asociate acestui dispozitiv.",
  "devices.findingsEmpty":
    "Nu există constatări asociate acestui dispozitiv în această scanare.",
  "devices.explanation": "De ce contează",
  "devices.noExplanation": "Nu a fost furnizată nicio explicație.",
  "devices.evidenceFamily": "Ce am observat",
  "devices.evidenceEnterprise": "Dovezi tehnice",
  "devices.remediation": "Remediere",
  "devices.noRemediation": "Nu au fost furnizate recomandări de remediere.",
  "devices.code": "Cod",
  "devices.description": "Descriere",
  "devices.severity": "Severitate",

  "scan.page.titleFamily": "Verifică-ți rețeaua",
  "scan.page.titleEnterprise": "Scanare rețea",
  "scan.page.subtitleFamily":
    "Importă un raport de scanare sau pornește o verificare autorizată a rețelei.",
  "scan.page.subtitleEnterprise":
    "Importă rezultate XML sau pornește o evaluare autorizată de backend.",

  "scan.import.title": "Importă rezultatele scanării",
  "scan.import.subtitleFamily":
    "Încarcă un raport XML CyberQuest pentru a vedea ce s-a găsit în rețeaua ta.",
  "scan.import.subtitleEnterprise":
    "Importă un raport XML compatibil CyberQuest. Backendul validează și salvează rezultatele.",
  "scan.import.dropTitle": "Trage fișierul XML aici",
  "scan.import.dropHint": "Doar fișiere XML · până la {size}",
  "scan.import.choose": "Alege fișierul",
  "scan.import.replace": "Înlocuiește fișierul",
  "scan.import.remove": "Elimină",
  "scan.import.selected": "Fișier selectat",
  "scan.import.upload": "Importă scanarea",
  "scan.import.uploading": "Se importă…",
  "scan.import.successTitle": "Scanare importată",
  "scan.import.successBody":
    "Scanarea a fost importată și rezultatele sunt disponibile.",
  "scan.import.successNoId":
    "Scanarea a fost importată, dar serverul nu a returnat un ID de scanare. Lista de scanări a fost reîmprospătată.",
  "scan.import.errorTitle": "Importul a eșuat",
  "scan.import.errorBody":
    "Scanarea nu a putut fi importată. Verifică fișierul și încearcă din nou.",
  "scan.import.forbidden": "Serverul a respins acest import (HTTP 403).",
  "scan.import.invalidType": "Alege un fișier .xml.",
  "scan.import.empty": "Fișierul selectat este gol.",
  "scan.import.tooLarge": "Fișierul depășește {size}.",
  "scan.import.invalidXml": "Fișierul nu este XML valid.",
  "scan.import.readError": "Fișierul nu a putut fi citit.",
  "scan.import.retryHint": "Poți corecta fișierul sau reîncerca.",

  "scan.live.title": "Pornește o scanare live",
  "scan.live.subtitleFamily":
    "Scanăm doar după ce confirmi că rețeaua este a ta sau că ai permisiunea de a o verifica.",
  "scan.live.subtitleEnterprise":
    "Pornește o evaluare autorizată de backend. Backendul aplică validarea țintelor și regulile de siguranță.",
  "scan.live.start": "Pornește scanarea",
  "scan.live.demoLabel":
    "Modul demo simulează o scanare live autorizată. Nu se efectuează operațiuni de rețea.",
  "scan.live.unavailableTitle": "Scanarea live nu este disponibilă",
  "scan.live.unavailableBody":
    "Nu este documentat un endpoint verificat pentru scanare live în această versiune. Importul XML rămâne disponibil.",
  "scan.live.confirmTitle": "Pornești o scanare autorizată?",
  "scan.live.confirmDescription":
    "Aceasta va solicita backendului CyberQuest să evalueze rețeaua selectată.",
  "scan.live.targetTitle": "Rețea detectată",
  "scan.live.target": "Țintă",
  "scan.live.interface": "Interfață",
  "scan.live.ssid": "Nume Wi-Fi",
  "scan.live.localIp": "Adresa ta IP",
  "scan.live.detecting": "Se detectează rețeaua locală…",
  "scan.live.targetUnavailable":
    "Nu am putut detecta o rețea care poate fi scanată. Verifică backendul și conexiunea la rețea.",
  "scan.live.targetMissing":
    "Nu a fost raportată nicio țintă. Regulile backendului nu pot autoriza scanarea.",
  "scan.live.targetHint":
    "Backendul validează această țintă conform regulilor de siguranță și o poate respinge.",
  "scan.live.pointAuthorized":
    "O cerere de scanare este trimisă backendului CyberQuest.",
  "scan.live.pointOwnership":
    "Scanează doar rețelele pe care le deții sau pentru care ai autorizare explicită.",
  "scan.live.pointGuardrails":
    "Backendul validează țintele și poate respinge scanările neautorizate.",
  "scan.live.authorization":
    "Confirm că dețin această rețea sau am permisiunea de a o scana.",
  "scan.live.cancel": "Anulează",
  "scan.live.confirm": "Confirmă și pornește",
  "scan.live.starting": "Se pornește…",
  "scan.live.errorTitle": "Scanarea nu a putut porni",
  "scan.live.errorBody":
    "Cererea de scanare a eșuat. Nu a fost pornită nicio scanare.",
  "scan.live.forbidden":
    "Backendul a respins această scanare (HTTP 403).",
  "scan.live.startedTitle": "Scanarea live a pornit",
  "scan.live.startedBody":
    "Scanarea rulează. Rezultatele vor apărea când backendul o finalizează.",

  "scan.list.title": "Scanări recente",
  "scan.list.subtitle": "Scanări returnate de backend.",
  "scan.list.refresh": "Reîmprospătează",
  "scan.list.loading": "Se încarcă scanările…",
  "scan.list.emptyTitle": "Nu există scanări încă",
  "scan.list.emptyBody":
    "Importă un raport XML sau pornește o scanare live autorizată.",
  "scan.list.errorTitle": "Lista de scanări este indisponibilă",
  "scan.list.viewResults": "Vezi rezultatele",
  "scan.list.viewDevices": "Vezi dispozitivele",

  "scan.status.running": "În curs",
  "scan.status.completed": "Finalizată",
  "scan.status.failed": "Eșuată",
  "scan.status.unknown": "Necunoscută",
  "scan.details.backToScan": "Înapoi la scanare",

  "theme.switchToDark": "Comută la tema întunecată",
  "theme.switchToLight": "Comută la tema luminoasă",
  "theme.dark": "Întunecat",
  "theme.light": "Luminos",

  "nav.notifications": "Notificări",
  "nav.academy": "Academia copiilor",
  "nav.senior": "Mod senior",
  "nav.phishingAwareness": "Conștientizare phishing",
  "nav.logsEmail": "Jurnale și e-mail",
  "nav.emailFindings": "Constatări e-mail",
  "networkMap.worldTitle": "Prezentare mondială a rețelei",
  "networkMap.worldSubtitle":
    "Prezentare schematică. Rețeaua locală este listată separat pentru că adresele IP private nu conțin coordonate geografice.",
  "networkMap.schematicBadge": "Prezentare schematică",
  "networkMap.mapKicker": "Harta lumii",
  "networkMap.mapTitle": "Context global, fără afirmații de locație",
  "networkMap.noGeolocation": "Fără geolocalizare",
  "networkMap.decorativeBadge": "Arce decorative",
  "networkMap.decorativeNodes": "Noduri luminoase — decorative",
  "networkMap.decorativeArcs":
    "Arce — decorative, nu trafic observat",
  "networkMap.decorativeNote":
    "Nodurile și arcele luminoase sunt doar un element vizual. Nu reprezintă gazde monitorizate, trafic, atacuri sau locații.",
  "networkMap.mapHudGrid": "Grilă schematică",
  "networkMap.mapHudNoGeo": "Fără geolocalizare",
  "networkMap.mapHudPrivate": "IP privat · nelocalizat",
  "networkMap.mapHudScope": "Context global",
  "networkMap.mapLocalUnlocated": "Rețeaua locală nu este plasată pe hartă",
  "networkMap.mapBadgeLocalOnly": "Date doar local",
  "networkMap.mapBadgeNoCdn": "Fără resurse externe",
  "networkMap.locationUnavailable": "Locație indisponibilă",
  "networkMap.mapAria":
    "Hartă mondială schematică cu continente abstracte. Rețeaua locală nu este plasată pe hartă.",
  "networkMap.mapNote":
    "Doar o schemă decorativă. Nu se face nicio interogare de geolocalizare către terți.",
  "networkMap.unlocatedTitle": "Rețele nelocalizate",
  "networkMap.unlocatedCount": "nelocalizate",
  "networkMap.unlocatedBody":
    "Adresele IPv4 private nu conțin date de locație. Rețeaua selectată este afișată aici, fără a-i atribui o locație falsă.",
  "networkMap.myNetwork": "Rețeaua mea",
  "networkMap.noScanTitle": "Nicio scanare de rețea disponibilă",
  "networkMap.noScanBody":
    "Nu există date de scanare. Nu este inventată nicio locație.",
  "networkMap.deviceCount": "{count} dispozitive",
  "networkMap.openLocal": "Deschide rețeaua locală",
  "networkMap.openScanner": "Deschide scanarea",
  "networkMap.legendTitle": "Legendă",
  "networkMap.legendSchematic":
    "Hartă schematică — decorativă, nu o afirmație de locație",
  "networkMap.legendLocal": "Rețeaua mea — locație indisponibilă",
  "networkMap.legendLogical": "Apartenență logică la rețea",
  "networkMap.disclaimer":
    "Legăturile reprezintă apartenența logică la rețea, nu trafic observat.",
  "networkMap.backToWorld": "Înapoi la harta lumii",
  "page.notifications": "Notificări",
  "page.academy": "Academia copiilor",
  "page.senior": "Mod senior",

  "academy.eyebrow": "Academia copiilor",
  "academy.welcomeTitle": "Salut! Sunt CyberBot.",
  "academy.welcomeBody":
    "Ești gata pentru o aventură în lumea securității online? Învață să observi trucurile, să creezi parole puternice și să-ți protejezi familia.",
  "academy.demoBadge": "Previzualizare demo",
  "academy.demoProgressNote":
    "XP este salvat doar în acest browser și nu este trimis către backend.",
  "academy.level": "Nivelul {level}",
  "academy.xp": "{xp} XP",
  "academy.progressLabel": "Progresul învățării",
  "academy.exploreGames": "Explorează mini-jocurile",
  "academy.backToFamily": "Panoul familiei",
  "academy.tipLabel": "Sfatul lui CyberBot",
  "academy.tip":
    "Nu împărtăși niciodată parola ta — nici măcar unui prieten.",
  "academy.missionsTitle": "Misiuni de învățare",
  "academy.missionsSubtitle":
    "Traseul tău de aventură. Misiunile se deschid când apar mini-jocurile.",
  "academy.game.phishing.title": "Detectivul de phishing",
  "academy.game.phishing.description":
    "Observă e-mailurile suspecte și alege ce este de făcut.",
  "academy.game.password.title": "Eroul parolelor",
  "academy.game.password.description":
    "Învață ce face o parolă puternică și sigură.",
  "academy.game.danger.title": "Observă pericolul",
  "academy.game.danger.description":
    "Găsește linkuri, site-uri și situații online riscante.",
  "academy.mission": "Misiunea {number}",
  "academy.gamesTitle": "Previzualizări de mini-jocuri",
  "academy.gamesSubtitle":
    "Trei aventuri sunt pregătite pentru tine.",
  "academy.preview": "Previzualizare",
  "academy.comingSoon": "În curând",
  "academy.achievementsTitle": "Insigne de realizare",
  "academy.achievementsSubtitle":
    "Obținute din activitățile de învățare pe care le-ai finalizat.",
  "academy.badge.firstSteps": "Primii pași",
  "academy.badge.phishingPro": "Expert phishing",
  "academy.badge.passwordMaster": "Maestru al parolelor",
  "academy.badge.safeExplorer": "Explorator sigur",
  "academy.locked": "Blocat",
  "academy.completedTitle": "Lecții finalizate",
  "academy.completedEmpty":
    "Încă nu ai finalizat lecții. Începe o misiune de învățare într-una dintre zone.",
  "academy.preview.comingSoonTitle": "Acest mini-joc apare în curând",
  "academy.preview.comingSoonBody":
    "Structura Academiei, misiunile și navigarea sunt pregătite. Jocul complet va fi livrat într-o poveste dedicată.",
  "academy.preview.learnTitle": "Ce vei învăța",
  "academy.preview.learnClues": "Citește cu atenție indiciile.",
  "academy.preview.learnChoice": "Alege acțiunea cea mai sigură.",
  "academy.preview.learnFeedback":
    "Învață din feedbackul primit imediat.",
  "academy.preview.back": "Înapoi la Academia copiilor",
  "academy.preview.startDisabled": "Începe mini-jocul",
  "academy.notFoundTitle": "Mini-jocul nu a fost găsit",
  "academy.notFoundBody": "Această aventură din Academie nu există.",

  "senior.brandEyebrow": "Mod senior",
  "senior.welcomeTitle": "Bun venit. Suntem aici să ajutăm.",
  "senior.welcomeBody":
    "Informații simple și pași clari pentru a fi în siguranță online.",
  "senior.backFamily": "Înapoi la panoul familiei",
  "senior.openAcademy": "Vizitează Academia copiilor",
  "senior.message.title": "Verifică un mesaj suspect",
  "senior.message.body":
    "Lipește un e-mail sau un mesaj și vezi dacă pare o înșelăciune.",
  "senior.message.comingSoon": "În curând",
  "senior.message.note":
    "Verificatorul nu este disponibil încă. Nu vom pretinde că analizăm un mesaj.",
  "senior.network.title": "Siguranța rețelei mele",
  "senior.network.loading": "Se încarcă ultima scanare…",
  "senior.network.error": "Nu am putut încărca ultima scanare.",
  "senior.network.retry": "Încearcă din nou",
  "senior.network.score": "Scor de securitate",
  "senior.network.devices": "{count} dispozitive găsite.",
  "senior.network.statusSecure": "Rețeaua ta pare bine protejată.",
  "senior.network.statusAttention": "Unele dispozitive trebuie verificate.",
  "senior.network.statusCritical":
    "Unele dispozitive necesită atenție curând.",
  "senior.network.statusUnknown":
    "Nu există un rezumat al riscului pentru această scanare.",
  "senior.network.running":
    "O scanare este încă în curs. Verifică din nou în curând.",
  "senior.network.failed": "Ultima scanare nu s-a finalizat.",
  "senior.network.noScan": "Nu există încă o scanare de afișat.",
  "senior.network.startScan": "Verifică-mi rețeaua",
  "senior.network.viewDevices": "Vezi dispozitivele mele",
  "senior.tips.title": "Sfaturi de siguranță",
  "senior.tips.1":
    "Nu împărtăși niciodată parola sau codurile bancare cu nimeni.",
  "senior.tips.2":
    "O bancă reală nu îți va cere niciodată parola prin e-mail.",
  "senior.tips.3":
    "Menține telefonul, calculatorul și routerul actualizate.",
  "senior.action.title": "Ce ar trebui să fac?",
  "senior.action.none":
    "Nu există o acțiune urgentă în ultima scanare.",
  "senior.action.error":
    "Nu putem sugera un pas următor acum.",
  "senior.action.openDashboard": "Deschide panoul familiei",

  "history.subtitle":
    "Revizuiește scanările anterioare, urmărește scorul și compară constatările de securitate.",
  "history.totalCount": "{count} scanări",
  "history.completedCount": "{count} finalizate",
  "assistant.title": "Întreabă despre scanarea ta",
  "assistant.subtitle":
    "Asistentul răspunde doar din scanarea pe care o alegi. Nu schimbă niciodată problemele găsite sau scorul.",
  "assistant.loadingScans": "Se încarcă scanările…",
  "assistant.noScans": "Nu există încă o scanare terminată. Fă sau importă o scanare, apoi întreabă aici.",
  "assistant.scansError": "Scanările nu au putut fi încărcate. Încearcă din nou mai târziu.",
  "assistant.scanLabel": "Scanarea despre care întrebi",
  "assistant.suggestionsLabel": "Întrebări sugerate",
  "assistant.suggest.dangerous": "Care e cel mai periculos dispozitiv?",
  "assistant.suggest.first": "Ce fac mai întâi?",
  "assistant.suggest.score": "Ce scor are rețeaua mea?",
  "assistant.suggest.finding": "Ce înseamnă SSH_OPEN?",
  "assistant.conversationLabel": "Conversația cu asistentul",
  "assistant.you": "Tu",
  "assistant.sourceLlm": "Răspuns generat cu AI",
  "assistant.sourceFallback": "Răspuns din reguli interne",
  "assistant.thinking": "Mă uit în scanare…",
  "assistant.error": "Asistentul nu a putut răspunde. Încearcă din nou.",
  "assistant.questionLabel": "Întrebarea ta",
  "assistant.placeholder": "De exemplu: e sigur că imprimanta mea are portul 9100 deschis?",
  "assistant.send": "Întreabă",
  "assistant.privacyNote":
    "Conversația nu se salvează. Se trimit doar datele minime din scanare, fără adrese MAC.",
  "history.delete.button": "Șterge-mi istoricul",
  "history.delete.title": "Ștergi tot istoricul?",
  "history.delete.body":
    "Toate scanările, dispozitivele, problemele și alertele salvate se șterg de pe acest laptop. Nu se poate anula.",
  "history.delete.confirm": "Șterge",
  "history.delete.cancel": "Renunță",
  "history.delete.error": "Istoricul nu a putut fi șters. Încearcă din nou.",
  "history.allScans": "Toate scanările",
  "history.allScansSubtitle":
    "Scanări returnate de backend, cele mai recente primele.",
  "history.table.date": "Data",
  "history.table.network": "Rețea",
  "history.table.score": "Scor",
  "history.table.status": "Stare",
  "history.table.findings": "Constatări",
  "history.table.scanId": "ID scanare",
  "history.table.actions": "Acțiuni",
  "history.scoreUnavailable": "Indisponibil",
  "history.viewDetails": "Vezi detalii",
  "history.compareAction": "Compară",
  "history.notCompleted":
    "Rezultatele vor apărea după finalizarea scanării.",
  "history.emptyTitle": "Nu există scanări încă",
  "history.emptyBody":
    "După o scanare de rețea sau un import XML, scanările vor apărea aici.",
  "history.chart.titleFamily": "Cum s-a schimbat scorul tău",
  "history.chart.titleEnterprise": "Evoluția scorului de securitate",
  "history.chart.eyebrow": "Trendul scorului",
  "history.chart.subtitle":
    "Doar scanările finalizate cu scor raportat. Scorurile lipsă nu sunt afișate.",
  "history.chart.points": "{count} scanări finalizate",
  "history.chart.emptyTitle": "Nu există încă un istoric al scorului",
  "history.chart.emptyBody":
    "Scanările finalizate cu un scor furnizat de backend vor apărea aici.",
  "history.chart.findings": "Constatări",
  "history.compare.eyebrow": "Comparație",
  "history.compare.title": "Înainte / După",
  "history.compare.subtitle":
    "Alege două scanări finalizate. Sunt comparate doar valorile backend.",
  "history.compare.selectBefore": "Scanarea anterioară",
  "history.compare.selectAfter": "Scanarea ulterioară",
  "history.compare.before": "Înainte",
  "history.compare.after": "După",
  "history.compare.improvement": "Îmbunătățire de securitate",
  "history.compare.decline": "Schimbare de securitate",
  "history.compare.noChange": "Fără schimbare de scor",
  "history.compare.points": "{points} puncte",
  "history.compare.scoresUnavailable":
    "Diferența de scor este indisponibilă",
  "history.compare.unavailableTitle":
    "Nu există suficiente scanări finalizate",
  "history.compare.unavailableBody":
    "Sunt necesare cel puțin două scanări finalizate pentru comparație.",
  "history.compare.newCountOne": "1 constatare nouă",
  "history.compare.newCountOther": "{count} constatări noi",
  "history.compare.noLongerCountOne":
    "1 constatare nu mai este raportată",
  "history.compare.noLongerCountOther":
    "{count} constatări nu mai sunt raportate",
  "history.compare.newTitle": "Constatări noi",
  "history.compare.persistentTitle": "Încă detectate",
  "history.compare.noLongerTitle": "Nu mai sunt detectate",
  "history.compare.newHintFamily":
    "Probleme noi găsite în scanarea ulterioară.",
  "history.compare.newHintEnterprise":
    "Constatări prezente doar în scanarea ulterioară.",
  "history.compare.persistentHintFamily":
    "Probleme găsite în ambele scanări.",
  "history.compare.persistentHintEnterprise":
    "Constatări confirmate de ambele scanări.",
  "history.compare.noLongerHintFamily":
    "Probleme negăsite în scanarea ulterioară. Acest lucru nu înseamnă întotdeauna că au fost reparate.",
  "history.compare.noLongerHintEnterprise":
    "Prezente anterior, absente ulterior. Absența nu este dovada remedierii.",
  "history.compare.newEmpty": "Nicio constatare nouă.",
  "history.compare.persistentEmpty":
    "Nicio constatare nu rămâne în ambele scanări.",
  "history.compare.noLongerEmpty":
    "Nicio constatare nu a dispărut.",
  "history.compare.noLongerNote":
    "O constatare care nu mai este detectată nu este dovada că vulnerabilitatea a fost remediată.",

  "history.compare.deviceChanges": "Modificări de dispozitive",
  "history.compare.deviceCounts":
    "Dispozitive înainte: {before} · după: {after}",
  "history.compare.devicesNew": "Dispozitive noi",
  "history.compare.devicesGone": "Dispozitive care nu mai sunt detectate",
  "history.compare.devicesNewEmpty": "Niciun dispozitiv nou.",
  "history.compare.devicesGoneEmpty": "Niciun dispozitiv nu a dispărut.",
  "history.compare.devicesChanged": "Posibile schimbări de identitate",
  "history.compare.devicesChangedHint":
    "Aceeași adresă IP poate fi atribuită altui dispozitiv; nu sunt numărate ca noi sau dispărute.",
  "history.compare.devicesChangedEmpty": "Nicio schimbare de identitate.",
  "history.compare.portChanges": "Modificări de porturi",
  "history.compare.portsOpened": "Porturi nou deschise",
  "history.compare.portsConfirmedClosed": "Porturi închise confirmat",
  "history.compare.portsNoLongerOpen":
    "Porturi care nu mai sunt raportate deschise",
  "history.compare.portsInconclusive": "Stări de port neconcludente",
  "history.compare.portsOpenedEmpty": "Niciun port nou deschis.",
  "history.compare.portsConfirmedEmpty": "Niciun port închis confirmat.",
  "history.compare.portsNoLongerEmpty":
    "Niciun port anterior deschis nu a dispărut.",
  "history.compare.portsInconclusiveEmpty":
    "Nicio stare de port neconcludentă.",
  "history.compare.portsNote":
    "Doar porturile închise explicit sunt confirmate. Un port lipsă din scanarea ulterioară nu dovedește că este închis; stările filtered sau open|filtered sunt neconcludente.",
  "history.compare.portLabel": "Portul {port}",
  "history.compare.portWas": "era {state}",
  "history.compare.portWasNotPresent": "nu exista în scanarea anterioară",
  "history.compare.portStateUnknown": "stare neraportată",
  "history.compare.detailsLoading":
    "Se încarcă modificările de dispozitive și porturi…",
  "history.compare.detailsUnavailable":
    "Modificările detaliate de dispozitive și porturi nu sunt disponibile pentru această comparație; scorurile și constatările sunt afișate în continuare.",
  "history.compare.unverifiedTitle": "Constatări neconfirmate",
  "history.compare.unverifiedHint":
    "Aceste constatări aparțineau unor dispozitive care au dispărut din scanarea ulterioară. Nu sunt dovada remedierii.",
  "history.compare.identityBefore": "Înainte",
  "history.compare.identityAfter": "După",

  "notifications.title": "Notificări",
  "notifications.subtitle":
    "Alerte generate din datele scanărilor tale.",
  "notifications.aria": "Notificări, {count} necitite",
  "notifications.unreadLabel": "Necitită",
  "notifications.markAllRead": "Marchează toate ca citite",
  "notifications.markRead": "Marchează ca citită",
  "notifications.viewAll": "Vezi toate notificările",
  "notifications.viewScan": "Vezi scanarea",
  "notifications.loading": "Se încarcă alertele…",
  "notifications.emptyTitle": "Ești la zi",
  "notifications.emptyBody":
    "Nu există alerte de securitate acum.",
  "notifications.errorTitle": "Notificările sunt indisponibile",
  "notifications.errorBody":
    "Nu am putut încărca alertele din datele scanărilor.",
  "notifications.generatedNoteTitle": "Generate din datele scanărilor",
  "notifications.generatedNote":
    "Aceste alerte sunt create în aplicație din scanările disponibile. Nu se trimit e-mailuri sau notificări push.",
  "notifications.backendNote":
    "Aceste alerte sunt generate de backendul CyberQuest din evenimentele scanărilor. Nu se trimit e-mailuri sau notificări push.",
  "notifications.typeAlert": "Alertă",
  "notifications.event.highFinding": "Constatare cu risc ridicat",
  "notifications.event.scoreBelow": "Scor sub prag",
  "notifications.event.newDevice": "Dispozitiv nou",
  "notifications.event.newPort": "Port nou deschis",
  "notifications.event.findingResolved": "Constatare rezolvată",
  "notifications.event.generic": "Alertă de securitate",
  "notifications.findingTitleFamily":
    "Rețeaua ta are o problemă de securitate nouă.",
  "notifications.findingTitleEnterprise":
    "Constatare nouă de severitate {severity}.",
  "notifications.scanCompletedTitle": "Scanare finalizată",
  "notifications.scanCompletedBody":
    "O scanare nouă pentru {network} este disponibilă.",
  "notifications.scanFailedTitle": "Scanare eșuată",
  "notifications.scanFailedBody":
    "Scanarea pentru {network} nu s-a finalizat.",
  "notifications.typeCompleted": "Finalizată",
  "notifications.typeFailed": "Eșuată",

  "family.dashboard.eyebrow": "Spațiu familie",
  "family.dashboard.title": "Rețeaua casei, pe scurt",
  "family.dashboard.subtitle":
    "O imagine simplă a ceea ce a găsit ultima scanare.",
  "family.dashboard.greeting": "Salut! Să păstrăm casa în siguranță.",
  "family.dashboard.scoreKicker": "Scorul de siguranță al rețelei",
  "family.dashboard.scoreBody":
    "Scorul vine din ultima scanare a rețelei. Misiunile de învățare nu îl modifică niciodată.",
  "family.dashboard.safeQuestion": "Este rețeaua casei în siguranță?",
  "family.dashboard.deviceQuestion": "Care dispozitiv are nevoie de atenție?",
  "family.dashboard.actionQuestion": "Ce ar trebui să fac în continuare?",
  "family.dashboard.attentionTitle": "Dispozitive de verificat",
  "family.dashboard.attentionBody":
    "Aceste dispozitive au constatări din ultima scanare.",
  "family.dashboard.attentionEmpty":
    "Niciun dispozitiv nu necesită atenție în această scanare.",
  "family.dashboard.findingCountOne": "1 constatare",
  "family.dashboard.findingCountOther": "{count} constatări",
  "family.dashboard.viewDevice": "Vezi dispozitivul",
  "family.dashboard.nextStepTitle": "Pasul următor recomandat",
  "family.dashboard.nextStepEmpty":
    "Ultima scanare nu a returnat o acțiune recomandată.",
  "family.dashboard.startMission": "Începe o misiune de învățare",
  "family.dashboard.devicesTitle": "Dispozitivele tale",
  "family.dashboard.devicesBody":
    "Ultima scanare a găsit {count} dispozitive.",
  "family.dashboard.devicesRisk":
    "{count} marcate ca necesitând atenție de către scanare.",
  "family.dashboard.devicesRiskUnavailable":
    "Această scanare nu a clasificat riscul dispozitivelor.",
  "family.dashboard.zonesTitle": "Zone de aventură",
  "family.dashboard.zonesBody":
    "Învață cum să-ți protejezi casa, o misiune pe rând.",
  "family.dashboard.viewZones": "Explorează toate zonele",
  "family.dashboard.missionsTitle":
    "Misiuni de învățare din această scanare",
  "family.dashboard.missionsBody":
    "Misiunile folosesc constatări reale din ultima scanare. Te învață ce înseamnă și ce recomandă scanarea.",
  "family.dashboard.missionsEmpty":
    "Ultima scanare nu a returnat constatări. Zonele rămân deschise pentru exersare.",
  "family.dashboard.viewAllMissions": "Vezi toate misiunile",
  "family.dashboard.alertsTitle": "Alerte importante",
  "family.dashboard.alertsEmpty": "Nu există alerte importante acum.",
  "family.dashboard.viewAlerts": "Deschide centrul de notificări",
  "family.dashboard.academyTitle": "Academia copiilor",
  "family.dashboard.academyBody":
    "Explorează trei lumi de învățare alături de CyberBot.",
  "family.dashboard.academyOpen": "Deschide Academia",
  "family.dashboard.seniorTitle": "Vedere simplă",
  "family.dashboard.seniorBody":
    "Text mai mare, mai puțini pași și indicații clare.",
  "family.dashboard.seniorOpen": "Deschide Modul senior",
  "family.dashboard.progressTitle": "Progresul învățării",
  "family.dashboard.progressBody":
    "XP arată doar învățarea. Este separat de scorul de siguranță al rețelei.",
  "family.dashboard.xpTotal": "{xp} XP",
  "family.dashboard.completedCountOne": "1 misiune finalizată",
  "family.dashboard.completedCountOther": "{count} misiuni finalizate",
  "family.dashboard.progressNote":
    "Progresul este salvat în acest browser și nu este trimis către backend.",
  "family.dashboard.refresh": "Reîmprospătează",
  "family.dashboard.scanInfo": "Scanare din {time}",
  "family.dashboard.findingSeverity": "Severitate",

  "zones.routerCastle.title": "Castelul routerului",
  "zones.routerCastle.subtitle": "Păzește poarta către rețeaua casei.",
  "zones.routerCastle.topicRouter": "Securitatea routerului",
  "zones.routerCastle.topicWifi": "Parolele Wi-Fi",
  "zones.routerCastle.topicFirmware": "Actualizările de firmware",
  "zones.routerCastle.topicConfiguration": "Configurarea rețelei",
  "zones.laptopLab.title": "Laboratorul laptopului",
  "zones.laptopLab.subtitle":
    "Păstrează calculatoarele sigure și actualizate.",
  "zones.laptopLab.topicUpdates": "Actualizări de software",
  "zones.laptopLab.topicServices": "Servicii expuse",
  "zones.laptopLab.topicConfiguration": "Configurări nesigure",
  "zones.laptopLab.topicProtection":
    "Protecția de bază a dispozitivului",
  "zones.smartHomeIsland.title": "Insula casei inteligente",
  "zones.smartHomeIsland.subtitle":
    "Ai grijă de camere, televizoare și alte dispozitive inteligente.",
  "zones.smartHomeIsland.topicCameras": "Camere inteligente",
  "zones.smartHomeIsland.topicTvs": "Televizoare inteligente",
  "zones.smartHomeIsland.topicIot": "Securitatea IoT",
  "zones.smartHomeIsland.topicConfiguration":
    "Configurarea dispozitivelor",
  "zones.open": "Explorează zona",
  "zones.backToAcademy": "Înapoi la Academie",
  "zones.backToDashboard": "Înapoi la panoul familiei",
  "zones.missionsTitle": "Misiuni în această zonă",
  "zones.missionsBody":
    "Misiunile se bazează pe constatările din {scan}.",
  "zones.emptyTitle": "Încă nu există misiuni aici",
  "zones.emptyBody":
    "Ultima scanare nu a găsit nimic în această zonă. Poți citi subiectele și reveni după o scanare nouă.",
  "zones.missionCountOne": "1 misiune",
  "zones.missionCountOther": "{count} misiuni",
  "zones.loading": "Se încarcă misiunile…",
  "zones.errorTitle": "Nu am putut încărca misiunile",
  "zones.errorBody":
    "Datele scanării nu au putut fi încărcate. Încearcă din nou.",
  "zones.retry": "Încearcă din nou",
  "zones.genericTitle": "Alte misiuni de exersare",
  "zones.genericBody":
    "Aceste constatări nu au putut fi asociate sigur unei zone, așa că folosesc o misiune generală de învățare.",
  "zones.completedNote":
    "Misiunile finalizate rămân finalizate în acest browser.",

  "mission.eyebrow": "Misiune de învățare",
  "mission.learningOnly": "Doar învățare",
  "mission.backToZone": "Înapoi la zonă",
  "mission.backToDashboard": "Înapoi la panou",
  "mission.titleFallback": "Misiune de securitate",
  "mission.findingTitle": "Ce a găsit scanarea",
  "mission.explanationTitle": "Ce înseamnă",
  "mission.recommendationTitle": "Ce recomandă scanarea",
  "mission.noRecommendation":
    "Scanarea nu a returnat o recomandare pentru această constatare.",
  "mission.stepsTitle": "Pași educaționali",
  "mission.stepsBackendNote":
    "Acești pași provin din ghidul CyberQuest pentru constatare.",
  "mission.stepsFallbackNote":
    "Backendul nu a oferit pași detaliați pentru această constatare. Acești pași de învățare folosesc recomandarea scanării și nu adaugă soluții tehnice.",
  "mission.genericStepUnderstand":
    "Citește explicația împreună cu un adult și asigură-te că ai înțeles.",
  "mission.genericStepRecommendation":
    "Urmează această recomandare împreună cu un adult: {recommendation}",
  "mission.genericStepVerify":
    "Rulează mai târziu o scanare nouă pentru a verifica dacă constatarea a dispărut.",
  "mission.start": "Începe misiunea",
  "mission.startTitle": "Ești gata să înveți?",
  "mission.startBody":
    "Vei citi pașii și îi vei marca pe măsură ce avansezi. Finalizarea înregistrează doar învățarea.",
  "mission.stepCheckbox": "Am citit și am înțeles acest pas",
  "mission.stepProgress": "{done} din {total} pași marcați",
  "mission.complete": "Finalizează misiunea",
  "mission.completedTitle": "Misiune finalizată",
  "mission.completedBody":
    "Ai terminat pașii de învățare. Scorul de siguranță al rețelei nu s-a schimbat, iar constatarea rămâne în scanare până când o scanare nouă o verifică.",
  "mission.xpEarned": "+{xp} XP obținute",
  "mission.xpAlready":
    "Această misiune a fost deja finalizată, deci nu se acordă XP suplimentar.",
  "mission.practiceNoXp":
    "Misiune de exersare — fără XP pentru această constatare.",
  "mission.severity": "Severitate",
  "mission.device": "Dispozitiv",
  "mission.zone": "Zonă",
  "mission.genericZone": "Misiune generală",
  "mission.scan": "Scanare",
  "mission.completedBadge": "Finalizată",
  "mission.notStartedBadge": "Neîncepută",
  "mission.notFoundTitle": "Misiunea nu a fost găsită",
  "mission.notFoundBody":
    "Această misiune nu există în scanarea selectată. Poate fi înlocuită de o scanare mai nouă.",
  "mission.incompleteScan":
    "Această scanare nu este finalizată, așa că misiunile nu sunt disponibile.",
  "mission.scoreNote":
    "Misiunile nu modifică niciodată scorul de securitate.",
  "mission.learningNote":
    "Această misiune înregistrează doar învățarea. Nu remediază constatarea și nu modifică scorul de securitate.",
  "mission.stepsAria": "Pași de învățare",
  "mission.completionProgress":
    "Progresul finalizării misiunii",
  "mission.cardStart": "Deschide misiunea",
  "mission.cardReview": "Revizuiește misiunea",
  "mission.cardXp": "+{xp} XP",
  "mission.cardPractice": "Exersare",
  "mission.cardNoDevice": "Dispozitivul nu este disponibil",

  "academy.zonesTitle": "Alege-ți aventura",
  "academy.zonesSubtitle":
    "Trei lumi, fiecare cu misiuni din ultima scanare.",
  "academy.zonesBody":
    "Misiunile se leagă de constatări reale. Finalizarea unei misiuni înregistrează învățarea — nu repară dispozitivul și nu schimbă scorul.",
  "academy.xpLabel": "XP de învățare",
  "academy.xpEarned": "{xp} XP obținute în acest browser",
  "academy.missionsAvailable":
    "{count} misiuni din ultima scanare",
  "academy.openZone": "Intră în zonă",
  "academy.noScanTitle": "Încă nu există scanări",
  "academy.noScanBody":
    "Rulează o scanare pentru a debloca misiunile din zonele de aventură.",
  "academy.companyMission": "Misiune generală",
  "academy.missionDone": "Finalizată",
  "academy.missionTodo": "Neîncepută",
  "academy.localProgressNote":
    "XP este salvat doar în acest browser. Este separat de scorul de siguranță al rețelei.",
  "academy.zonesEmpty": "Încă nu există misiuni",
  "academy.completedMissionsOne": "1 misiune finalizată",
  "academy.completedMissionsOther": "{count} misiuni finalizate",
  "academy.welcomeGreeting":
    "Bine ai revenit, exploratorule! Alege o zonă, finalizează o misiune și urmărește cum crește nivelul tău de învățare.",
  "academy.levelLabel": "Nivelul {level}",
  "academy.xpTotal": "{xp} XP în total",
  "academy.progressToNext":
    "{current} / {required} XP până la Nivelul {next}",
  "academy.levelRule": "Fiecare 100 XP ridică nivelul tău de învățare.",
  "academy.continueLearning": "Continuă învățarea",
  "academy.chooseMission": "Alege o misiune",
  "academy.playGame": "Joacă",
  "academy.continueGame": "Continuă",
  "academy.xpReward": "+{xp} XP",
  "academy.awarenessTitle": "Conștientizare phishing",
  "academy.awarenessDescription":
    "Citește patru mesaje fictive, învață semnele de alarmă și află un scor de conștientizare. Nu este un joc cu XP.",
  "academy.awarenessBadge": "Scor de conștientizare",
  "academy.awarenessCta": "Începe evaluarea",
  "academy.gamesNote":
    "Doar jocurile finalizate pot fi jucate. Jocurile marcate „În curând” deschid o previzualizare și nu acordă încă XP.",
  "academy.achievementUnlocked": "Deblocată",
  "academy.achievementLocked": "Blocată",
  "academy.achievementProgress": "{current} / {target}",
  "academy.progressTitle": "Progresul tău",
  "academy.activitiesCompletedOne": "1 activitate de învățare finalizată",
  "academy.activitiesCompletedOther":
    "{count} activități de învățare finalizate",
  "academy.lastCompleted": "Ultima finalizare: {time}",
  "academy.noCompletedYet":
    "Finalizează o misiune în orice zonă pentru a-ți începe progresul.",
  "academy.noPersonalData":
    "Nu este nevoie de cont. Nu se colectează nume sau date personale.",

  "achievements.firstMission.title": "Prima misiune",
  "achievements.firstMission.description":
    "Finalizează prima misiune de învățare.",
  "achievements.threeActivities.title": "Trei aventuri",
  "achievements.threeActivities.description":
    "Finalizează trei activități de învățare.",
  "achievements.zoneExplorer.title": "Exploratorul zonelor",
  "achievements.zoneExplorer.description":
    "Finalizează o misiune în Castelul routerului, Laboratorul laptopului și Insula casei inteligente.",
  "achievements.firstQuiz.title": "Începător la quiz",
  "achievements.firstQuiz.description":
    "Finalizează un quiz când quizurile devin disponibile.",

  "mission.cyberBotIntro":
    "Salut! Te ghidez eu. Citește fiecare pas împreună cu un adult și bifează-l când îl înțelegi.",
  "mission.cyberBotPraise":
    "Excelent! Ai terminat o misiune de învățare. Scorul rețelei nu s-a schimbat — este doar progres de învățare.",
  "mission.levelUpTitle": "Nivel nou!",
  "mission.levelUpBody": "Ai ajuns la Nivelul {level}.",
  "mission.newAchievementsTitle": "Insigne noi",

  "academy.difficulty.beginner": "Începător",
  "achievements.firstGame.title": "Primul caz",
  "achievements.firstGame.description":
    "Finalizează un mini-joc din Academia copiilor.",

  "phishing.eyebrow": "Joc din Academia copiilor",
  "phishing.title": "Detectivul de phishing",
  "phishing.subtitle":
    "Citește mesaje fictive și decide: sigur sau suspect?",
  "phishing.backToAcademy": "Înapoi la Academia copiilor",
  "phishing.intro.title": "Devino detectiv de phishing",
  "phishing.intro.body":
    "Escrocii folosesc premii, urgență și linkuri ca să păcălească oamenii. Citește fiecare mesaj și caută indiciile înainte să alegi.",
  "phishing.intro.howTitle": "Cum se joacă",
  "phishing.intro.how.1":
    "Citește cu atenție expeditorul, subiectul și mesajul.",
  "phishing.intro.how.2": "Alege Sigur sau Suspect.",
  "phishing.intro.how.3":
    "Citește indiciile și învață din fiecare răspuns.",
  "phishing.intro.fiction":
    "Toate mesajele, persoanele și adresele din acest joc sunt fictive. Nu introduce niciodată parole sau coduri reale și nu deschide linkuri din mesaje neașteptate.",
  "phishing.start": "Începe jocul",
  "phishing.replayNote":
    "Ai terminat deja acest joc. Rejucarea este pentru exersare și nu oferă XP suplimentar.",
  "phishing.round": "Mesajul {current} din {total}",
  "phishing.progressLabel": "Progresul jocului",
  "phishing.question": "Acest mesaj este sigur sau suspect?",
  "phishing.safe": "Sigur",
  "phishing.safeHint": "Fără semne de alarmă",
  "phishing.suspicious": "Suspect",
  "phishing.suspiciousHint": "Ceva pare în neregulă",
  "phishing.format.sms": "SMS",
  "phishing.format.chat": "Chat",
  "phishing.format.email": "E-mail",
  "phishing.from": "De la",
  "phishing.subject": "Subiect",
  "phishing.feedback.correctTitle": "Excelent, detectivule!",
  "phishing.feedback.correctBody": "Ai observat semnele de alarmă.",
  "phishing.feedback.incorrectTitle": "Nu chiar!",
  "phishing.feedback.incorrectBody":
    "Acest mesaj este {answer}. Uită-te la indiciile de mai jos.",
  "phishing.feedback.yourAnswer": "Răspunsul tău: {answer}",
  "phishing.feedback.correctAnswer": "Răspunsul corect: {answer}",
  "phishing.feedback.cluesTitle": "Indicii de phishing",
  "phishing.feedback.cyberBotCorrect":
    "Le-am văzut și eu! Ai verificat expeditorul și cererea înainte să alegi.",
  "phishing.feedback.cyberBotIncorrect":
    "A fost unul dificil. Să ne uităm împreună la indicii.",
  "phishing.next": "Mesajul următor",
  "phishing.seeResults": "Vezi rezultatele",
  "phishing.exitNote":
    "Dacă pleci înainte de final, nu primești XP.",
  "phishing.results.title": "Caz închis!",
  "phishing.results.subtitle":
    "Iată cum te-ai descurcat ca detectiv de phishing.",
  "phishing.results.correct": "Răspunsuri corecte",
  "phishing.results.score": "{correct} din {total}",
  "phishing.results.accuracy": "Precizie",
  "phishing.results.xpEarned": "+{xp} XP obținute",
  "phishing.results.xpNone":
    "Fără XP suplimentar — acest joc a fost deja finalizat.",
  "phishing.results.perfect":
    "Scor perfect! Ești un adevărat detectiv de phishing.",
  "phishing.results.good":
    "Bună treabă! Ai observat majoritatea trucurilor.",
  "phishing.results.practice":
    "Fiecare detectiv continuă să învețe. Citește indiciile și încearcă din nou.",
  "phishing.results.summaryTitle": "Sfaturi de detectiv",
  "phishing.results.summaryBody":
    "Verifică expeditorul, fii atent la urgență, ai grijă la linkuri și nu împărtăși niciodată parole sau coduri de verificare.",
  "phishing.playAgain": "Joacă din nou",
  "phishing.cyberBotResults":
    "Bun exercițiu! Recunoașterea acestor semne îți ajută familia să fie mai în siguranță.",
  "phishing.results.xpNote":
    "XP este doar progres de învățare și nu modifică niciodată scorul de securitate al rețelei.",

  "achievements.passwordHero.title": "Eroul parolelor",
  "achievements.passwordHero.description":
    "Finalizează mini-jocul Eroul parolelor.",

  "password.eyebrow": "Joc din Academia copiilor",
  "password.title": "Eroul parolelor",
  "password.subtitle":
    "Alege varianta cea mai puternică și învață cum funcționează passfrazele.",
  "password.backToAcademy": "Înapoi la Academia copiilor",
  "password.intro.title": "Devino un erou al parolelor",
  "password.intro.body":
    "CyberBot are nevoie de ajutorul tău. Alege varianta cea mai puternică în fiecare provocare și învață cum să creezi o passfrază lungă și unică.",
  "password.intro.howTitle": "Cum se joacă",
  "password.intro.how.1": "Citește cu atenție variantele.",
  "password.intro.how.2": "Alege varianta cea mai puternică.",
  "password.intro.how.3":
    "Citește explicația după fiecare răspuns.",
  "password.intro.demoNote":
    "Parolele și passfrazele din acest joc sunt exemple fictive. Nu le folosi niciodată pentru un cont real, nu împărtăși o parolă reală și nu introduce niciodată o parolă reală într-un joc.",
  "password.start": "Începe jocul",
  "password.replayNote":
    "Ai terminat deja acest joc. Rejucarea este pentru exersare și nu oferă XP suplimentar.",
  "password.challenge": "Provocarea {current} din {total}",
  "password.progressLabel": "Progresul jocului",
  "password.topicLabel": "Subiect de învățare",
  "password.feedback.correctTitle": "Alegere excelentă!",
  "password.feedback.correctBody":
    "Ai observat varianta mai puternică.",
  "password.feedback.incorrectTitle": "Bună încercare!",
  "password.feedback.incorrectBody":
    "Varianta cea mai puternică este afișată mai jos. Să vedem de ce.",
  "password.feedback.strongest": "Varianta cea mai puternică",
  "password.feedback.yourChoice": "Alegerea ta: {choice}",
  "password.feedback.cyberBotCorrect":
    "Bună treabă! Lung și unic este un început puternic.",
  "password.feedback.cyberBotIncorrect":
    "Nu-i nimic — fiecare erou continuă să învețe. Să citim explicația.",
  "password.next": "Provocarea următoare",
  "password.seeResults": "Vezi rezultatele",
  "password.exitNote":
    "Dacă pleci înainte de final, nu primești XP.",
  "password.results.title": "Antrenamentul de erou s-a încheiat!",
  "password.results.subtitle":
    "Iată cum te-ai descurcat la Eroul parolelor.",
  "password.results.correct": "Răspunsuri corecte",
  "password.results.score": "{correct} din {total}",
  "password.results.accuracy": "Precizie",
  "password.results.xpEarned": "+{xp} XP obținute",
  "password.results.xpNone":
    "Fără XP suplimentar — acest joc a fost deja finalizat.",
  "password.results.perfect":
    "Scor perfect! Ești un erou al parolelor.",
  "password.results.good":
    "Excelent! Ai recunoscut majoritatea variantelor mai puternice.",
  "password.results.practice":
    "Fiecare erou continuă să exerseze. Citește sfaturile și încearcă din nou.",
  "password.results.summaryTitle": "Sfaturi de erou",
  "password.results.summaryBody":
    "Alege passfraze lungi și unice, din cuvinte fără legătură. Evită numele, cuvintele comune și modelele simple și nu refolosi niciodată o parolă.",
  "password.results.xpNote":
    "XP este doar progres de învățare și nu modifică niciodată scorul de securitate al rețelei.",
  "password.playAgain": "Joacă din nou",
  "password.cyberBotResults":
    "Antrenament reușit! O passfrază lungă și unică este un obicei puternic.",

  "senior.home.title": "Cu ce ai nevoie de ajutor?",
  "senior.home.subtitle": "Alege una dintre cele trei opțiuni de mai jos.",
  "senior.home.action.message.title": "Am primit un mesaj suspect",
  "senior.home.action.message.description":
    "Verifică în siguranță un mesaj suspect. Acesta rămâne pe acest dispozitiv.",
  "senior.message.pageSubtitle":
    "Acest instrument nu este încă disponibil. Când va fi gata, va explica modul sigur de verificare a unui mesaj.",
  "senior.home.action.network.title": "Este rețeaua mea sigură?",
  "senior.home.action.network.description":
    "Vezi un rezumat simplu al rețelei casei.",
  "senior.home.action.learn.title":
    "Învață să te protejezi online",
  "senior.home.action.learn.description":
    "Exersează situații realiste de înșelăciune, în ritmul tău.",
  "senior.page.backHome": "Înapoi la Modul senior",
  "senior.network.pageSubtitle":
    "O privire simplă asupra rețelei casei tale.",
  "senior.network.simpleSafe": "Rețeaua ta pare în siguranță.",
  "senior.network.simpleAttention":
    "Rețeaua ta are nevoie de puțină atenție.",
  "senior.network.simpleCritical":
    "Rețeaua ta are nevoie de ajutor curând.",
  "senior.network.statusUnavailable":
    "Scanarea nu a oferit o evaluare de siguranță.",
  "senior.network.heading": "Rețeaua casei tale",
  "senior.network.safetyScore":
    "Scor de siguranță: {score} din 100",
  "senior.network.scanTime": "Ultima verificare: {time}",
  "senior.network.devicesLabel": "Dispozitive",
  "senior.network.problemsLabel": "Probleme găsite",
  "senior.network.devicesFoundOne": "1 dispozitiv găsit",
  "senior.network.devicesFoundOther": "{count} dispozitive găsite",
  "senior.network.problemsFoundOne":
    "1 problemă de securitate găsită",
  "senior.network.problemsFoundOther":
    "{count} probleme de securitate găsite",
  "senior.network.devicesAttentionOne":
    "1 dispozitiv poate avea nevoie de o verificare.",
  "senior.network.devicesAttentionOther":
    "{count} dispozitive pot avea nevoie de o verificare.",
  "senior.network.recommendedTitle": "Ce recomandăm",
  "senior.network.noAction":
    "Nu există o problemă specifică de rezolvat acum.",
  "senior.network.seeWhatToDo": "Vezi ce ar trebui să fac",
  "senior.network.checkAgain": "Verifică din nou rețeaua",
  "senior.network.simpleNote":
    "Acest rezumat folosește ultima scanare a rețelei. Nu îți arată adrese tehnice.",
  "senior.network.runningTitle":
    "Verificarea rețelei este încă în curs",
  "senior.network.failedTitle":
    "Verificarea rețelei nu s-a încheiat",
  "senior.message.comingSoonTitle":
    "Verificatorul de mesaje nu este încă disponibil",
  "senior.learn.title":
    "Lecții simple pentru siguranța online",
  "senior.learn.subtitle":
    "Exersează situații realiste și alege răspunsul cel mai sigur.",
  "senior.learn.tip": "Sfatul {number}",
  "senior.learn.moreComing":
    "Mai multe lecții vor apărea în curând.",
  "senior.guide.title": "Să îmbunătățim siguranța rețelei",
  "senior.guide.problemTitle": "Problema",
  "senior.guide.problemFallback": "O problemă de securitate",
  "senior.guide.deviceType": "Acesta este {type}.",
  "senior.guide.stepProgress": "Pasul {current} din {total}",
  "senior.guide.progressLabel": "Progresul ghidului",
  "senior.guide.back": "Înapoi",
  "senior.guide.next": "Pasul următor",
  "senior.guide.finish": "Finalizează",
  "senior.guide.exit": "Ieși din ghid",
  "senior.guide.sourceBackend":
    "Acești pași provin din ghidul CyberQuest pentru această problemă.",
  "senior.guide.sourceScan":
    "Scanarea a oferit această recomandare. S-ar putea să ai nevoie de ajutorul cuiva care cunoaște dispozitivul.",
  "senior.guide.noSteps":
    "Scanarea nu a oferit un ghid pas cu pas pentru această problemă.",
  "senior.guide.doneTitle":
    "Ai terminat de citit pașii recomandați.",
  "senior.guide.doneBody":
    "Rulează o nouă scanare pentru a verifica dacă problema mai există.",
  "senior.guide.rescan": "Verifică din nou rețeaua",
  "senior.guide.backOverview": "Înapoi la rezumatul rețelei",
  "senior.guide.notFoundTitle":
    "Nu am găsit această problemă",
  "senior.guide.notFoundBody":
    "Problema nu apare în scanarea selectată. Reîntoarce-te la rezumatul rețelei și încearcă din nou.",

  "phishingCheck.subtitle":
    "Lipește mai jos un mesaj suspect. Este verificat pe acest dispozitiv și nu este trimis nicăieri.",
  "phishingCheck.instructionsTitle": "Cum verifici un mesaj",
  "phishingCheck.instructions":
    "Lipește mesajul întreg, apoi alege Verifică mesajul. Nu adăuga parola sau date private.",
  "phishingCheck.label": "Mesajul de verificat",
  "phishingCheck.placeholder": "Lipește aici mesajul suspect.",
  "phishingCheck.counter": "{count} / {max} caractere",
  "phishingCheck.hint":
    "Mesajul este verificat doar în acest browser. Nu este trimis, salvat sau înregistrat.",
  "phishingCheck.check": "Verifică mesajul",
  "phishingCheck.clear": "Șterge mesajul",
  "phishingCheck.examplesTitle": "Exemple pe care le poți încerca",
  "phishingCheck.examplesNote":
    "Aceste mesaje sunt inventate pentru exersare. Nu folosi un mesaj real.",
  "phishingCheck.example.badge": "Exemplu",
  "phishingCheck.example.bank.label": "Mesaj de la bancă",
  "phishingCheck.example.bank.text":
    "URGENT: Contul tău bancar va fi blocat astăzi. Verifică-ți contul acum la bank-verify.example și confirmă parola și codul primit prin SMS. Acționează acum.",
  "phishingCheck.example.parcel.label": "Mesaj despre colet",
  "phishingCheck.example.parcel.text":
    "Coletul tău nu a putut fi livrat. Plătește o taxă de livrare de 3 lei în următoarele 2 ore la delivery-pay.example pentru a-l primi.",
  "phishingCheck.example.prize.label": "Mesaj despre un premiu",
  "phishingCheck.example.prize.text":
    "Felicitări! Ai câștigat un card cadou de 500 lei. Revendică premiul acum la prize.example/claim, plătește o taxă de 10 lei și trimite numărul cardului pentru a-l primi.",
  "phishingCheck.error.empty":
    "Introdu sau lipește un mesaj pentru verificare.",
  "phishingCheck.truncated":
    "Mesajul este foarte lung. Au fost verificate doar primele 5.000 de caractere.",
  "phishingCheck.privacy":
    "Mesajul rămâne pe acest dispozitiv. Nu este trimis către un server, salvat sau înregistrat.",
  "phishingCheck.resultsHeading": "Ce am observat",
  "phishingCheck.count": "Semne de avertizare găsite: {count}",
  "phishingCheck.assessment.several":
    "Au fost detectate mai multe semne de avertizare",
  "phishingCheck.assessment.some":
    "Au fost detectate unele semne de avertizare",
  "phishingCheck.assessment.none":
    "Nu am observat semne evidente de avertizare",
  "phishingCheck.disclaimer":
    "Niciun verificator nu poate garanta că un mesaj este sigur. Dacă ceva pare neînregulă, verifică organizația folosind un număr de telefon sau un site pe care îl știi deja.",
  "phishingCheck.findingsTitle": "Semne de avertizare",
  "phishingCheck.findingsEmpty":
    "Nu am găsit semnele de avertizare pe care le caută acest verificator. Aceasta nu înseamnă că mesajul este sigur.",
  "phishingCheck.evidenceLabel": "Text observat",
  "phishingCheck.linkNotOpened":
    "A fost găsit text asemănător unui link, dar nu a fost deschis.",
  "phishingCheck.recommendationsTitle": "Ce ar trebui să faci?",
  "phishingCheck.rec.doNotClick":
    "Nu face clic pe linkurile din acest mesaj.",
  "phishingCheck.rec.doNotShare":
    "Nu împărtăși parole, coduri PIN sau coduri de verificare.",
  "phishingCheck.rec.doNotSendMoney":
    "Nu trimite bani sau carduri cadou doar pe baza acestui mesaj.",
  "phishingCheck.rec.slowDown":
    "Nu te grăbi. Mesajele urgente sunt un truc des folosit.",
  "phishingCheck.rec.verifyOfficial":
    "Verifică cererea folosind site-ul oficial al organizației sau un număr de telefon pe care îl știi deja.",
  "phishingCheck.rec.askTrusted":
    "Cere ajutorul unei persoane de încredere dacă nu ești sigur.",
  "phishingCheck.rec.noGuarantee":
    "Niciun verificator nu poate promite că un mesaj este sigur. Dacă ceva pare neînregulă, nu răspunde și nu face clic.",
  "phishingCheck.rule.urgency.title":
    "Îți cere să acționezi urgent",
  "phishingCheck.rule.urgency.explanation":
    "Escrocii folosesc termene scurte și frica pentru a te împiedica să gândești atent.",
  "phishingCheck.rule.sensitiveInfo.title":
    "Cere informații private",
  "phishingCheck.rule.sensitiveInfo.explanation":
    "O organizație reală nu îți va cere parola, codul PIN sau codul de verificare printr-un mesaj.",
  "phishingCheck.rule.links.title": "Conține un link",
  "phishingCheck.rule.links.explanation":
    "Linkurile pot duce la un site fals. Am găsit text asemănător unui link, dar nu l-am deschis. Un link singur nu dovedește că mesajul este fals.",
  "phishingCheck.rule.financial.title":
    "Cere bani sau o plată",
  "phishingCheck.rule.financial.explanation":
    "Taxele neașteptate și cererile de bani sunt frecvente în înșelăciuni.",
  "phishingCheck.rule.reward.title": "Oferă un premiu surprinzător",
  "phishingCheck.rule.reward.explanation":
    "Premiile neașteptate sunt folosite des pentru a obține bani sau date private.",

  "antiScam.category.banking": "Bancă",
  "antiScam.category.parcel": "Livrare colet",
  "antiScam.category.prize": "Premiu sau loterie",
  "antiScam.category.family": "Impersonare familie",
  "antiScam.introTitle": "Exersează recunoașterea înșelăciunilor",
  "antiScam.introBody":
    "Citește o situație fictivă scurtă, alege răspunsul cel mai sigur și vezi un sfat practic.",
  "antiScam.instructions1":
    "Nu te grăbi. Citește toată situația.",
  "antiScam.instructions2": "Alege răspunsul care ți se pare mai sigur.",
  "antiScam.instructions3":
    "Citește explicația și sfatul după fiecare alegere.",
  "antiScam.fictionalNote":
    "Toate situațiile, persoanele și organizațiile sunt fictive. Nu introduce date personale reale.",
  "antiScam.start": "Începe învățarea",
  "antiScam.progress": "Scenariul {current} din {total}",
  "antiScam.progressLabel": "Progresul învățării",
  "antiScam.situationLabel": "Situația",
  "antiScam.answerHint": "Alege un răspuns.",
  "antiScam.feedback.correctTitle":
    "Acesta este răspunsul cel mai sigur.",
  "antiScam.feedback.incorrectTitle":
    "Această alegere poate fi riscantă.",
  "antiScam.feedback.yourChoice": "Ai ales: {answer}",
  "antiScam.feedback.correctChoice": "Răspunsul cel mai sigur: {answer}",
  "antiScam.explanationTitle": "De ce contează",
  "antiScam.adviceTitle": "Ce să faci",
  "antiScam.next": "Scenariul următor",
  "antiScam.seeRecap": "Vezi rezumatul",
  "antiScam.recapTitle": "Exersarea s-a încheiat",
  "antiScam.recapSubtitle":
    "Ai terminat toate situațiile. Aceste idei te pot ajuta, dar nimeni nu poate garanta că orice înșelăciune va fi recunoscută.",
  "antiScam.recapCount":
    "{correct} din {total} răspunsuri au ales varianta cea mai sigură.",
  "antiScam.principlesTitle": "Cinci idei de reținut",
  "antiScam.principle1":
    "Nu te grăbi când cineva îți cere să acționezi imediat.",
  "antiScam.principle2":
    "Nu împărtăși niciodată parole, coduri PIN sau coduri de verificare.",
  "antiScam.principle3":
    "Nu trimite bani doar pe baza unui mesaj neașteptat.",
  "antiScam.principle4":
    "Verifică cererile prin contacte oficiale sau cunoscute anterior.",
  "antiScam.principle5":
    "Cere ajutorul unei persoane de încredere dacă nu ești sigur.",
  "antiScam.practiceAgain": "Exersează din nou",
  "antiScam.backHome": "Înapoi la Modul senior",

  "logsEmail.title": "Analiza jurnalelor și e-mailurilor",
  "logsEmail.subtitle":
    "Inspectează un fișier .eml suspect cu analizorul local. Analiza jurnalelor de sistem nu este disponibilă în API-ul actual.",
  "logsEmail.badges.emailAvailable": "Analiză EML disponibilă",
  "logsEmail.badges.logsUnavailable": "Analiza jurnalelor indisponibilă",
  "logsEmail.tabs.logs": "Jurnale de sistem",
  "logsEmail.tabs.email": "Analiză e-mail",
  "logsEmail.tabs.aria": "Secțiuni de analiză",
  "logsEmail.logs.title": "Analiza jurnalelor de sistem nu este disponibilă",
  "logsEmail.logs.body":
    "Contractul actual al backendului nu documentează niciun endpoint de analiză pentru jurnale Windows sau Linux. CyberQuest nu va încărca, analiza sau inventa rezultate de jurnale.",
  "logsEmail.logs.point1":
    "Pentru analiza fișierelor este documentat doar POST /api/eml/analyze.",
  "logsEmail.logs.point2":
    "Niciun fișier de jurnal nu este citit, încărcat sau interpretat în această pagină.",
  "logsEmail.logs.point3":
    "Această secțiune rămâne indisponibilă până când un endpoint este documentat în docs/api.md.",
  "logsEmail.logs.openEmail": "Deschide analiza e-mail",
  "logsEmail.email.panelTitle": "Analiza unui e-mail suspect",
  "logsEmail.email.panelSubtitle":
    "Încarcă un fișier .eml salvat. Backendul returnează indicii și limitări, nu un verdict.",
  "logsEmail.email.dropTitle": "Trage aici un fișier .eml",
  "logsEmail.email.dropHint": "Mesaj salvat · maximum {size}",
  "logsEmail.email.choose": "Alege fișierul .eml",
  "logsEmail.email.remove": "Elimină fișierul selectat",
  "logsEmail.email.fileError.invalidType":
    "Alege un fișier salvat cu extensia .eml.",
  "logsEmail.email.fileError.empty": "Fișierul selectat este gol.",
  "logsEmail.email.fileError.tooLarge":
    "Fișierul depășește limita de 1 MB pentru analiza e-mailului.",
  "logsEmail.email.fileError.invalidContent":
    "Backendul nu a putut citi fișierul ca e-mail. Salvează mesajul din aplicația de e-mail ca .eml.",
  "logsEmail.email.fileError.required":
    "Alege un fișier .eml (un e-mail salvat).",
  "logsEmail.email.analyze": "Analizează e-mailul",
  "logsEmail.email.analyzing": "Se analizează…",
  "logsEmail.email.analyzingStatus":
    "Fișierul este trimis analizorului local.",
  "logsEmail.email.analyzeAnother": "Analizează alt fișier",
  "logsEmail.email.errorTitle": "E-mailul nu a putut fi analizat",
  "logsEmail.email.errorBody":
    "Cererea de analiză a eșuat. Fișierul nu a fost interpretat în această pagină.",
  "logsEmail.email.privacyNote":
    "Fișierul este trimis doar backendului local CyberQuest. Pagina nu afișează corpul sau HTML-ul e-mailului, nu deschide linkuri și nu execută atașamente.",
  "logsEmail.email.noResultTitle": "Încă nu există analiză",
  "logsEmail.email.noResultBody":
    "Alege un fișier .eml și rulează analiza. Câmpurile returnate de backend vor apărea aici.",
  "logsEmail.email.disclaimerTitle": "Analizează indiciile în context",
  "logsEmail.email.disclaimerBody":
    "Indicatorii detectați nu sunt dovada unei compromiteri. Rezultatele trebuie analizate în context.",
  "logsEmail.email.partialTitle": "Răspuns de analiză parțial",
  "logsEmail.email.partialBody":
    "Unele secțiuni documentate lipsesc din răspuns. Câmpurile lipsă apar ca nefurnizate și nu sunt deduse.",
  "logsEmail.email.resultsKicker": "Analiză EML de la backend",
  "logsEmail.email.resultsTitle": "Rezultatele analizei e-mailului",
  "logsEmail.email.resultsSummary":
    "Indicii returnate de backend: {count}",
  "logsEmail.email.thresholdStatus":
    "{count} indicii sunt la sau peste pragul local {threshold}.",
  "logsEmail.email.thresholdNone":
    "Niciun indiciu nu este la sau peste pragul local {threshold}.",
  "logsEmail.email.cluesTitle": "Indicii",
  "logsEmail.email.cluesSubtitle":
    "Indicii de la backend, afișate ca text inert în ordinea returnată.",
  "logsEmail.email.resultsCount": "{count} din {total} indicii",
  "logsEmail.email.filterStrength": "Intensitate",
  "logsEmail.email.allStrengths": "Toate intensitățile",
  "logsEmail.email.filterSearch": "Căutare",
  "logsEmail.email.searchPlaceholder": "Cod, dovadă sau explicație",
  "logsEmail.email.noMatches":
    "Niciun indiciu nu corespunde filtrelor.",
  "logsEmail.email.strength.high": "Ridicat",
  "logsEmail.email.strength.medium": "Mediu",
  "logsEmail.email.strength.low": "Scăzut",
  "logsEmail.email.aboveThreshold": "La sau peste pragul local",
  "logsEmail.email.noCluesTitle":
    "Această analiză nu a identificat indicii",
  "logsEmail.email.noCluesBody":
    "Absența unui indiciu nu înseamnă că mesajul este sigur. Citește limitările de mai jos și verifică mesajele neașteptate prin alt canal.",
  "logsEmail.email.headersTitle": "Antetele e-mailului",
  "logsEmail.email.from": "De la",
  "logsEmail.email.replyTo": "Reply-To",
  "logsEmail.email.returnPath": "Return-Path",
  "logsEmail.email.subject": "Subiect",
  "logsEmail.email.date": "Data",
  "logsEmail.email.receivedHops": "Salturi Received",
  "logsEmail.email.authTitle": "Valori de autentificare din antete",
  "logsEmail.email.authNote":
    "Acestea sunt valori scrise în antetele mesajului. CyberQuest nu face verificări DNS sau de semnătură.",
  "logsEmail.email.linksTitle": "Linkuri detectate",
  "logsEmail.email.linksNote":
    "Afișate ca text inert, cu domenii defangate. Niciun link nu a fost deschis sau făcut clicabil.",
  "logsEmail.email.displayDomain": "Text afișat",
  "logsEmail.email.mismatch": "Nepotrivire",
  "logsEmail.email.noLinks": "Nu au fost returnate linkuri.",
  "logsEmail.email.attachmentsTitle": "Atașamente",
  "logsEmail.email.attachmentsNote":
    "Atașamentele nu au fost deschise, decodate, descărcate sau executate.",
  "logsEmail.email.noAttachments":
    "Nu au fost returnate atașamente.",
  "logsEmail.email.limitationsTitle": "Limitările analizei",
  "logsEmail.email.limitationsUnavailable":
    "Backendul nu a returnat text despre limitări pentru această analiză.",
  "logsEmail.threshold.title": "Prag de notificare (local)",
  "logsEmail.threshold.description":
    "Alege ce intensități de indicii returnate de backend sunt evidențiate ca importante în această pagină.",
  "logsEmail.threshold.label": "Evidențiază indiciile de la nivelul",
  "logsEmail.threshold.openNotifications": "Deschide centrul de notificări",
  "logsEmail.threshold.localNote":
    "Acesta este doar un prag local de evidențiere. Nu creează alerte pe server, e-mailuri sau notificări push. Centrul de notificări existent continuă să afișeze notificările backend.",

  "phishingAwareness.title": "Capcana phishing",
  "phishingAwareness.subtitleFamily":
    "Citește patru mesaje fictive, alege răspunsul cel mai sigur și află scorul tău de conștientizare.",
  "phishingAwareness.subtitleEnterprise":
    "O evaluare scurtă de conștientizare phishing cu mesaje fictive. Este independentă de scorul de securitate al rețelei.",
  "phishingAwareness.backToAcademy":
    "Înapoi la Academia pentru copii",
  "phishingAwareness.backToDashboard": "Înapoi la panoul de control",
  "phishingAwareness.progress": "Scenariul {current} din {total}",
  "phishingAwareness.progressLabel": "Progresul evaluării",
  "phishingAwareness.intro.badge": "Evaluare de conștientizare",
  "phishingAwareness.intro.lastScore": "Scor anterior: {score}%",
  "phishingAwareness.intro.title": "Poți recunoaște capcana?",
  "phishingAwareness.intro.body":
    "Mesajele de phishing folosesc des urgența, frica sau un premiu ca să te facă să acționezi înainte să verifici. Această evaluare scurtă arată patru capcane comune și răspunsul mai sigur.",
  "phishingAwareness.intro.howTitle": "Cum funcționează",
  "phishingAwareness.intro.how1":
    "Citește mesajul fictiv și verifică expeditorul.",
  "phishingAwareness.intro.how2":
    "Alege răspunsul pe care l-ai folosi în realitate.",
  "phishingAwareness.intro.how3":
    "Vezi imediat semnalele de alarmă și sfatul practic.",
  "phishingAwareness.intro.fiction":
    "Toate mesajele, expeditorii și organizațiile sunt fictive. Nu trimite date personale reale și nu accesa adresele menționate.",
  "phishingAwareness.intro.separation":
    "Această evaluare este separată de scorul de securitate al rețelei și nu îl modifică. Nu oferă XP în Academia pentru copii.",
  "phishingAwareness.intro.statScenarios": "scenarii fictive",
  "phishingAwareness.intro.statScale": "scor de conștientizare",
  "phishingAwareness.start": "Începe evaluarea",
  "phishingAwareness.senderLabel": "De la",
  "phishingAwareness.subjectLabel": "Subiect",
  "phishingAwareness.fictionNote":
    "Mesaj fictiv. Nu răspunde și nu trimite date personale.",
  "phishingAwareness.answerHint": "Alege răspunsul cel mai sigur.",
  "phishingAwareness.channel.sms": "SMS",
  "phishingAwareness.channel.chat": "Chat",
  "phishingAwareness.channel.email": "E-mail",
  "phishingAwareness.category.banking": "Înșelăciune bancară",
  "phishingAwareness.category.delivery": "Înșelăciune cu livrare",
  "phishingAwareness.category.prize": "Înșelăciune cu premiu",
  "phishingAwareness.category.impersonation": "Impersonare",
  "phishingAwareness.feedback.correctTitle": "Bună observație.",
  "phishingAwareness.feedback.incorrectTitle":
    "Așa funcționează o capcană de phishing.",
  "phishingAwareness.feedback.yourChoice": "Ai ales: {answer}",
  "phishingAwareness.feedback.correctChoice":
    "Răspunsul cel mai sigur: {answer}",
  "phishingAwareness.feedback.indicatorsTitle": "Semne de alarmă",
  "phishingAwareness.feedback.recommendationTitle":
    "Ce să faci în schimb",
  "phishingAwareness.next": "Scenariul următor",
  "phishingAwareness.seeResults": "Vezi scorul de conștientizare",
  "phishingAwareness.results.scoreLabel": "Conștientizare phishing",
  "phishingAwareness.results.kicker": "Evaluare finalizată",
  "phishingAwareness.results.title":
    "Scorul tău de conștientizare phishing",
  "phishingAwareness.results.subtitle":
    "Ai ales răspunsul cel mai sigur în {correct} din {total} scenarii fictive.",
  "phishingAwareness.results.formula":
    "{correct} corecte ÷ {total} scenarii × 100 = {score}%",
  "phishingAwareness.results.band.start":
    "Acesta este un punct de plecare. Citește semnele de alarmă de mai jos și reia evaluarea când ești pregătit.",
  "phishingAwareness.results.band.developing":
    "Ai recunoscut unele capcane. Reia indicatorii și evaluarea pentru mai multă siguranță.",
  "phishingAwareness.results.band.good":
    "Un rezultat solid. Privește din nou scenariile ratate și exersează recunoașterea semnelor de alarmă.",
  "phishingAwareness.results.band.strong":
    "Conștientizare puternică. Verifică în continuare mesajele neașteptate prin canale oficiale cunoscute.",
  "phishingAwareness.results.band.perfect":
    "Ai identificat toate capcanele. Rămâi precaut: niciun scor nu garantează protecția împotriva phishingului.",
  "phishingAwareness.results.separation":
    "Scorul de conștientizare phishing măsoară doar această evaluare. Nu modifică niciodată scorul de securitate al rețelei sau XP-ul din Academia pentru copii.",
  "phishingAwareness.results.notGuarantee":
    "Un scor de 100% nu garantează protecția. Mesajele de phishing se schimbă constant, așa că verifică în continuare cererile neașteptate.",
  "phishingAwareness.results.reviewTitle": "Revizuirea scenariilor",
  "phishingAwareness.results.correct": "Răspuns sigur ales",
  "phishingAwareness.results.incorrect": "Răspuns nesigur ales",
  "phishingAwareness.restart": "Reia evaluarea",
};
