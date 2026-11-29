# Bernio Teacher – privacy v2 (PŘIPRAVENO, NENASAZENO)

## Rozsah
Větve teacher-privacy-v2 v Bernio, bernio2, bernio3. V main žádná změna.
Worker: cloudflare/privacy-worker.js. Zachovává api/join, api/beat, api/event a obal QR. Nový QR má privacyVersion:2; aktualizované kalkulačky požadují přidělený kód žáka, ne jméno. Stávající kalkulačky technicky přijmou přidělený kód jako přezdívku, ale ještě nebrání zadání jména před odesláním.
Učitel zadá soukromý klíč; jména (volitelná) a mapa náhodných kódů zůstávají v sessionStorage v daném prohlížeči. Přidělené náhodné kódy je potřeba rozdat jednotlivě, ne promítat. Při ztrátě sessionStorage uvidí učitel jen kódy. Sdílený odkaz vyžaduje stejný učitelský klíč; jména se nesdílejí. Klíč není v URL, uložišti ani zdrojovém kódu.

## Nasazení – pouze mimo písemku
1. Nejprve ověř na testovacím Workeru a samostatné testovací D1 (bez reálných jmen). Pro testovací kopie stránek nastav API_BASE na testovací Worker; v produkci zachovej současnou URL.
2. V dashboardu Cloudflare Workers & Pages otevři examqr. V Settings → Variables and Secrets přidej **Secret** s názvem TEACHER_KEY a hodnotou nejméně 32 znaků, ideálně 32 náhodných bajtů v hex/base64. Použij správce hesel. Nevkládej klíč do GitHubu, do chatu ani do odkazu.
3. Zkontroluj existující D1 binding DB. Nová verze vytváří oddělené tabulky privacy_* při prvním úspěšném přihlášení učitele (autentizovaný POST /api/init).
4. Vlož cloudflare/privacy-worker.js do editoru a nasazuj pouze při řízeném přechodu na nové frontendové větve. Původní Teacher bez klíče nebude s v2 kompatibilní. Před nasazením zachovej možnost rollbacku kódu, ne obnovu databáze s osobními údaji.
5. Settings → Triggers / Cron Triggers: přidej * * * * * (každou minutu). Po aktivaci ověř skutečný průběh scheduled a kontrolní dotaz, že expirovaná místnost nezůstává v aktivní D1. Bez triggeru není automatické fyzické mazání zaručené, pouze expirace přístupu.
6. Zkontroluj Observability: vypni nepotřebné persistované Workers Logs, invocation logs, traces, Logpush a další externí logování. Prověř případné dříve uložené logy; kód je sám neodstraňuje.
7. Proveď kontrolu knihovny QR z CDN před produkčním nasazením (ideálně lokální prověřená kopie nebo SRI). Zůstala převzatá ze stávajícího Teacheru.
8. Po ověření publikuj všechny 3 větve do main koordinovaně, aktualizuj verze service worker cache a v případě Bernio 3 verzování exam.js; ověř aktuální PWA na žákovských telefonech. Staré cache/QR nepoužívat.
9. Přihlas se v Teacheru, vyplň délku a počet žáků nebo lokální seznam jmen. Vygeneruj QR a rozdej náhodné kódy. Pro ověření použij fiktivní jména. Zkus vstup, neplatný kód, druhé použití téhož kódu, opuštění, výpadek internetu, zavření a reload.
10. Tlačítko Ukončit a smazat po potvrzení odstraní účastníky, aliasy a místnost z aktivní D1, až poté lokální záznamy. Neodemyká automaticky kalkulačku. Pokud učitel zapomene, místnost expiruje po konci okna QR + nastavené délce písemky (1–180 min) a cron ji odstraní. Neosobní kód místnosti a den zůstávají nejdéle do dalšího dne, aby nešlo znovu použít starý QR.

## Staré údaje
Nový Worker staré tabulky nečte ani nepřepisuje, ale staré záznamy tím nejsou smazané.
Až po ověření, že neběží žádná písemka a jde o správnou databázi, v D1 Console zkontroluj počty:
SELECT COUNT(*) FROM participants;
SELECT COUNT(*) FROM rooms;
SELECT COUNT(*) FROM codes;
Pokud nejsou povinnosti uchovat konkrétní údaje a chceš je odstranit, proveď:
DELETE FROM participants;
DELETE FROM rooms;
DELETE FROM codes;
Potom znovu ověř počty. Nikdy tento příkaz nespouštěj během zkoušky.
D1 Time Travel je vždy zapnuté (Free 7 dní, Paid 30 dní); DELETE není okamžitá nevratná likvidace všech záloh. Existující logy a exporty se musí řešit zvlášť. Jména v nové D1 nejsou; pseudonymní stavová data přesto mohou být osobní údaje. GDPR soulad nelze potvrdit pouhým technickým auditem; se školou ověř právní základ, informování žáků, zpracovatelské podmínky, umístění a retenci dat.
Dokumentace: https://developers.cloudflare.com/workers/configuration/secrets/ ; https://developers.cloudflare.com/workers/configuration/cron-triggers/ ; https://developers.cloudflare.com/d1/reference/time-travel/ ; https://developers.cloudflare.com/workers/observability/logs/workers-logs/

## Testy a omezení
27/27 scénářů skutečného JS Workeru s mock D1, HTTP a kryptografickými adaptéry: autentizace, origin, validační chyby, QR, doba expirace, join, beat/event, close, cron a Cache-Control.
11/11 scénářů skutečného Teacher JS s mock DOM/API: starý Worker odmítnut před odesláním klíče, autorizovaná inicializace, kód bez jmen, lokální mapování, QR, selhání a úspěch mazání.
Syntaxe Workeru, učitelské stránky a aktualizovaných skriptů kalkulaček ověřena. Netestováno skutečné D1 provedení SQL, reálné Cloudflare nasazení, přístup do účtu, nastavení Cronu/logování, fyzické telefony, QR kamera ani nová PWA cache. Bez těchto kontrol nejde o ověřené produkční nasazení.
