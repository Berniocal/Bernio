# Bernio Teacher – Privacy v3 (PŘIPRAVENO, NENASAZENO)

Větev se historicky jmenuje `teacher-privacy-v2`, ale obsahuje protokol v3. Produkční main všech tří repozitářů ani Cloudflare nebyly změněny.

## Použití
- Učitel nemusí zadávat heslo ani vytvářet globální Secret. Zvolí kód místnosti, přidá několik žáků (1–99), volitelně dopíše jména a nastaví dobu písemky. Každý žák dostane unikátní náhodné číslo 1–99. Číslo není bezpečné ověření totožnosti; učitel musí rozdat čísla individuálně a sledovat, že se připojí správný žák.
- V prohlížeči vznikají 4 nezávislé náhodné 256bitové klíče: owner (správa/uzavření), view (jen čtení), join (v QR pro žáky), shareKey (AES-GCM pro mapu jmen). Worker uchovává SHA-256 otisky prvních tří a shareKey pouze během aktivní místnosti. QR obsahuje pouze join klíč, ne owner/view/shareKey.
- Jména jsou v sessionStorage a paměti učitelského prohlížeče, nikdy v HTTP požadavku ani D1. Sdílený odkaz má view klíč a šifrovaný seznam jmen v URL fragmentu (#view=...). Fragment není součástí HTTP požadavku. Přijímající stránka po ověření platnosti odkazu načte shareKey z Workeru, rozšifruje jména lokálně a odstraní fragment z adresního řádku. Odkaz umožňuje jen sledování, ne ukončení. Změny jmen po sdílení se přenášejí novým odkazem.
- Link je přenosný soukromý klíč. Nesdílej veřejně; během platnosti jej může použít každý, kdo jej obdrží. Po vypršení nelze z Workeru získat stav ani dešifrovací klíč. Nelze odvolat již zobrazená, zkopírovaná či jinak uložená jména ani vynutit mazání na zavřeném/offline zařízení. Při dalším otevření aplikace po expiraci proběhne místní úklid.
- Sledování končí po uzavření okna pro připojení (max. 5 min) + zvolené délce písemky (1–180 min, stejný den). Při explicitním ukončení se vymažou záznamy účastníků, čísla a klíče v aktivní D1 v jedné transakci; pokud učitel zapomene, Cron každou minutu čistí expirované místnosti. Expirace přístupu funguje nezávisle na Cronu; fyzické mazání vyžaduje funkční Cron. Neosobní kód místnosti a den zůstávají do dalšího dne jako ochrana proti opakovanému použití QR. Předčasné smazání samo o sobě neodemyká kalkulačky.

## Nasazení – pouze mimo písemku
1. Nejprve ověř na testovacím Workeru a samostatné testovací D1 bez reálných jmen. Pro testovací kopie stránek nastav API_BASE na testovací Worker; v produkci zachovej současnou URL.
2. V dashboardu Cloudflare Workers & Pages otevři examqr, ověř D1 binding DB. Tajná proměnná TEACHER_KEY není potřeba. Vlož cloudflare/privacy-worker.js; nové tabulky private3_* vzniknou automaticky při vytváření místnosti nebo cron běhu.
3. Nastav Settings → Triggers / Cron Triggers: * * * * * (každou minutu). Ověř skutečný scheduled běh a že expirovaná místnost, účastníci, čísla a shareKey nezůstávají v aktivní D1. Cloudflare uvádí, že změna Cronu se může šířit až 15 minut.
4. Zkontroluj Observability: vypni nepotřebné persistované Workers Logs, invocation logs, traces, Logpush a další externí logování. Prověř případné dříve uložené logy; kód je sám neodstraňuje. Vyhodnoť zpracovatelské podmínky, lokalitu dat a informační povinnost školy.
5. U veřejného vytváření místností bez účtu nastav přiměřený rate limit pro POST /api/qr. CORS není autentizace; ochrana proti hádání kódu žáka je omezená (platný tajný join klíč z QR a nejvýše 300 pokusů na místnost). Úmyslné hádání čísla jiného žáka nebo vyčerpání limitu je stále možné. Omezení je kompromis pro školní použití.
6. Prověř QR knihovnu z CDN; jde o původní externí závislost. Pro produkci doporučeno ověřit integritu/vendoring. Koordinuj publikaci nových větví Bernio, bernio2, bernio3 s Workerem a aktualizací PWA cache (Bernio 3 exam.js). Staré kalkulačky nepředávají joinToken v3 a nemohou se připojit; starý Teacher neumí v3. Během nasazení nesmí běžet písemka.
7. Prakticky otestuj QR kameru, všechny tři kalkulačky, dvě nezávislá zařízení/prohlížeče, neplatné a duplicitní číslo, opuštění aplikace, výpadek internetu, vypršení doby, explicitní ukončení, znovuotevření starého odkazu a smazání skutečné D1. Použij pouze fiktivní jména.

## Staré údaje
Nový Worker staré tabulky nečte ani nepřepisuje, ale staré záznamy nejsou tím automaticky smazané. Až po ověření správné databáze a že neběží písemka, zkontroluj počty:
```sql
SELECT COUNT(*) FROM participants;
SELECT COUNT(*) FROM rooms;
SELECT COUNT(*) FROM codes;
```
Pokud nejsou povinnosti uchovat konkrétní údaje, odstraň:
```sql
DELETE FROM participants;
DELETE FROM rooms;
DELETE FROM codes;
```
Potom ověř počty. Nikdy tento příkaz nespouštěj během zkoušky. Pokud byla někdy nasazena v2, prověř i její tabulky privacy_* a stará místní data. V této konverzaci nebyla nasazena.
D1 Time Travel je vždy zapnuté (Free 7 dní, Paid 30 dní); DELETE není okamžitá nevratná likvidace ze všech záloh, zálohy mohou obsahovat i původní shareKey. Sdílený odkaz není absolutní garance zapomenutí již získaných jmen. Pseudonymní stavová data mohou být osobní údaje. GDPR soulad nelze potvrdit pouhým technickým auditem.
Dokumentace: https://developers.cloudflare.com/workers/configuration/cron-triggers/ ; https://developers.cloudflare.com/d1/reference/time-travel/ ; https://developers.cloudflare.com/workers/observability/logs/workers-logs/

## Testování
26/26 scénářů Worker JS s mock D1, HTTP a kryptografickými adaptéry (oddělení klíčů, čísla, limity, join, close, cron, žádné cachování). 14/14 scénářů Teacher JS se simulovaným DOM, API a kryptografickými adaptéry (dvě samostatné session, nepřenášení jmen v požadavcích, sdílený odkaz, expirace, smazání). 4/4 izolované testy skutečné Web Crypto AES-GCM v Node (UTF-8 česká jména, odmítnutí nesprávného klíče, místnosti a poškozeného ciphertextu). Syntaxe tří kalkulaček ověřena. Není prověřena skutečná D1, Cloudflare účet, nasazení, QR knihovna v ostrém prohlížeči, fyzické telefony ani skutečné SQL provedení. Nejde o ověřené produkční nasazení.
