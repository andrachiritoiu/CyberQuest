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
  "nav.devices": "Dispozitive",
  "nav.findings": "Constatări de securitate",
  "nav.history": "Istoric scanări",
  "nav.education": "Educație de securitate",
  "nav.settings": "Setări",
  "nav.soon": "În curând",
  "nav.aria": "Navigare principală",

  "header.menu": "Deschide navigarea",
  "header.mode": "Modul interfeței",
  "header.language": "Limba",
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
  "common.demoBannerTitle": "Date demo",
  "common.demoBannerBody":
    "Acest panou afișează o scanare simulată a unei rețele de domiciliu exemplu. CyberQuest nu a scanat o rețea reală.",
  "common.backToDashboard": "Înapoi la panoul de control",
  "common.retry": "Reîncearcă",
  "common.loading": "Se încarcă scanarea demo…",
  "common.errorTitle": "Scanarea nu a putut fi încărcată",
  "common.errorBody": "Datele scanării nu au putut fi citite. Te rugăm să reîncerci.",
  "common.emptyTitle": "Încă nu există date de scanare",
  "common.emptyBody":
    "După finalizarea unei scanări, dispozitivele și constatările vor apărea aici.",

  "sidebar.demoTitle": "Spațiu demo",
  "sidebar.demoBody": "Doar date simulate — nicio rețea reală nu a fost scanată.",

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

  "priority.kickerFamily": "Dispozitivul care necesită atenție",
  "priority.kickerEnterprise": "Activ prioritar",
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

  "action.kickerFamily": "Primul tău pas",
  "action.kickerEnterprise": "Remediere prioritară",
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
  "scan.mockNoticeTitle": "Mod demo",
  "scan.mockNoticeBody":
    "Importurile și scanările live sunt simulate în acest browser. Nu se efectuează operațiuni de rețea și XML-ul încărcat nu este executat.",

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
  "page.notifications": "Notificări",
  "page.academy": "Academia copiilor",
  "page.senior": "Mod senior",

  "academy.eyebrow": "Academia copiilor",
  "academy.welcomeTitle": "Salut! Sunt CyberBot.",
  "academy.welcomeBody":
    "Ești gata pentru o aventură în lumea securității online? Învață să observi trucurile, să creezi parole puternice și să-ți protejezi familia.",
  "academy.demoBadge": "Previzualizare demo",
  "academy.demoProgressNote":
    "Progresul demo este ilustrativ și nu este salvat încă.",
  "academy.level": "Nivelul {level}",
  "academy.xp": "40 / 100 XP",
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
  "academy.missionXP": "+{xp} XP",
  "academy.gamesTitle": "Mini-jocuri disponibile",
  "academy.gamesSubtitle":
    "Trei aventuri sunt pregătite pentru tine.",
  "academy.preview": "Previzualizare",
  "academy.comingSoon": "În curând",
  "academy.achievementsTitle": "Insigne de realizare",
  "academy.achievementsSubtitle":
    "Blocate până la lansarea mini-jocurilor.",
  "academy.badge.firstSteps": "Primii pași",
  "academy.badge.phishingPro": "Expert phishing",
  "academy.badge.passwordMaster": "Maestru al parolelor",
  "academy.badge.safeExplorer": "Explorator sigur",
  "academy.locked": "Blocat",
  "academy.completedTitle": "Lecții finalizate",
  "academy.completedEmpty":
    "Încă nu ai finalizat lecții. Mini-jocurile vor apărea în curând.",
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
};
