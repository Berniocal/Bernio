# Bernio 1 – audit Vector W886184 a plán oprav

Cíl: zachovat hlavní aplikaci https://bernio.cz/Bernio/ a její školní zkouškový režim. Nezavádět nový testovací rozcestník. Opravy provádět přímo v hlavním index.html, po každé etapě regresní testy a aktualizace SW.

## Referenční podklady

- Fotografie Vector W886184 od uživatele: dvouřádkový lineární S-V.P.A.M., klávesy odpovídají rodině MS; na klávesnici jsou ON/OFF, REPLAY, SHIFT/ALPHA, M+/M−, DT/CL, INS, ENG a šipka zpět, a b/c / d/c, DMS a šipka zpět, Pol/Rec, nCr/nPr, e, dvojtečka.
- https://www.hracky-xl.cz/kalkulacka-vedecka-vector/ — potvrzuje model, 240 funkcí a 10+2 míst.
- Oficiální český referenční návod Casio fx-82MS: https://support.casio.com/global/cs/calc/manual/fx-82MS_85MS_220PLUS_300MS_350MS_cs/
- Přesný návod Vector W886184 veřejně nedohledán. Na výslovný pokyn uživatele je návod Casio fx-82MS závaznou funkční předlohou Bernio 1; fyzická shoda s Vector zůstává neověřená. Počty zahrnují různé varianty operací, režimy a statistické veličiny.

## Etapy (stav po auditu)

1. [x] Identifikace modelu a soupis kláves.
2. [x] První oprava editoru: sdílené vizuální jednotky pro renderer, DEL a obě šipky, pevné mocniny jako jednotka MS, odstranění pozůstatků SUPMARK, trig včetně hyperbolických inverzí, Ans, log/ln, Rnd, zlomkové a DMS separátory. SHIFT DEL = přepnutí INS; klávesnice PC používá stejné levé/pravé šipky. DEL při výsledku nezachovává starý výsledek.
3. [~] Základní výpočty a domény: opravené záporné smíšené zlomky, d/c, záporná trigonometrická hodnota, necelý faktoriál/nPr/nCr, lichá odmocnina, nulový index, tan 90°, konečné výsledky a limit 10^100. Zbývá parser implicitního násobení, priorita unárního mínus a mocnin, auto-dovírání, procenta, EXP, hraniční přesnost, limity, detailní chybové zprávy a umístění kurzoru. Zvláště ručně editované indexy odmocnin (aktuálně prefix jednou jednotkou).
4. [~] Paměť/ALPHA: M+/M−, RCL/STO, ALPHA e, stav M, CLR, X/Y z Pol/Rec. Zbývá projít všech devět proměnných, chování Ans a CLR podle režimu, opakované použití hodnot a potvrzení všech sekvencí. Ověřit bezpečné vymazání paměti před školním testem.
5. [~] REPLAY: implementována historie v COMP, ↑/↓, návrat k výrazu a editace, zachování Ans, indikátory historie, vymazání při změně výpočtového režimu/začátku zkoušky. Zkontrolovat opakované = a rozlišení výsledku vs. úpravy. Implementováno postupné vyhodnocování výrazů oddělených dvojtečkou (ALPHA Pol), indikátor Disp. Zbývá ověřit úplné klávesové sekvence v prohlížeči.
6. [~] Vědecké funkce: základní trig/log/exp/mocniny, nCr/nPr, Rnd/Ran#, DMS, Pol/Rec jsou v kódu; ověřeny některé početní příklady. Zbývá přesný Rnd podle FIX/SCI, ENG posuny v obou směrech (SHIFT ENG), úhlové převody DRG a SHIFT DMS, chování při kombinaci DMS s trig, nepřímá násobení, hraniční hodnoty a přesnost.
7. [~] SD/REG: opraveno zadávání hodnot/párů, opakované DT a CL, příklad SD z návodu. Zbývá četnost přes středník, editace hodnot a četností při procházení dat, procházení REG a přechody režimů, oddělené vymazání statistiky Scl od Mcl, všech šest regresí (Lin, Log, Exp, Pwr, Inv, Quad), koeficienty a predikce x/y, stabilní rozptyl.
8. [ ] Nastavení a vzhled: kontrola MODE/CLR, FIX/SCI/NORM, desetinného oddělovače, zápisu s mantisou a exponentem, ON/OFF (QR tlačítko je specifické pro Bernio, nezrušit), případně kontrast a limit 79 kroků jen pokud dává smysl pro web. Žádné změny vzhledu bez ověření.
9. [ ] Testy celé aplikace: skutečné klikání/touch i PC klávesnice, všechny klávesy SHIFT/ALPHA, 300+ generovaných příkladů, statistika, REG, přepínání režimů a okrajové případy. Otestovat více velikostí displeje, mobil a offline PWA.
10. [ ] Bernio Teacher: porovnat s novějšími Bernio; ne měnit protokol naslepo. Ověřit 5× skutečné AC bez automatického AC při startu, START QR, blokování odchodu, vymazání paměti/historie při startu, opakovaný token, heartbeat, kamera, offline, konec zkoušky; nejprve izolované mock testy bez živých záznamů žáků. Po ověření nasadit případné opravy do hlavní aplikace.

## Testy a historie

- `node tests.cjs` – 69 kontrol přímo z produkčního HTML: vykreslovací jednotky, DEL, posun oběma směry, zlomky, vědecké výpočty, M+/M−/clear a skutečná obsluha DT/CL přes simulaci onPD. Kontroly provedeny v JS/V8 s náhradou Node assert. Bez živých Teacher záznamů.
- 51ca462: oprava editoru a vybraných matematických hranic.
- 17751bb: oprava M+, pamětí a statistických vstupů.
- 4b0eff1: oprava M−, opakovaného DT a CL.
- 72c31ad: oprava registrace dvojic REG a nové testy.
- Zatím neověřeno na fyzickém Vector ani v živém mobilním prohlížeči. Neoznačovat úplnou emulaci 240 funkcí za hotovou.

## Další etapa – fx-82MS jako závazná předloha

- 704a843: historie REPLAY s přibližně 150 jednotkami paměti, ALPHA Pol (:), postupné vyhodnocování přes =, PC Enter a šipky, oprava automatického startovního AC a počítání pěti skutečných stisků. Historie se maže při vstupu do zkouškového režimu a výběru výpočtového režimu. AC zachovává historii; úplné chování historie ještě ověřit proti fyzickému zařízení.
- Priorita: záporné znaménko pod mocninou, pevné x²/x³/x⁻¹ jako postfixové funkce, obecné mocniny zleva doprava, základní implicitní násobení, dovření koncových závorek. Rnd podle FIX/SCI/NORM. Zbývají jemné rozdíly priorit implicitního násobení typu A/B, domény a přesnost.
- 39c3602: ENG a SHIFT ENG mění exponent po třech, místo přepínače ENG. Přidané testy podle příkladů Casio.
- 90/90 regresních kontrol, včetně historie 2,4,6 a vícenásobného výrazu 2+3:Ans×4 (5 a 20). Testováno v JS/V8, nikoli na reálném telefonu. Žádné skutečné Teacher záznamy. Aktualizace SW v84.
- Další: SD/REG četnosti a všech šest regresí, úhlové jednotky DMS v kombinovaných výrazech, procenta, formát a kompletní browser a Teacher testy. Zachovat PWA i QR.

## Další etapa – SD/REG podle fx-82MS

- 5d4cd4c: četnosti v SD (x;f) i REG (x,y;f), skutečné vážené součty a rozptyl, procházení x/y/Freq šipkami, oprava přes =, přidání přes DT, mazání CL, Scl oddělené od Mcl. Četnosti uloženy jako váhy, bez vytváření milionů kopií. Limit četnosti 999999999 je webové implementační rozhodnutí, nikoli ověřený fyzický limit.
- Kvadratická regrese: koeficient C místo r, třetí stránka S-SUM (Σx³, Σx²y, Σx⁴), predikce x̂₁/x̂₂/ŷ ve správném pořadí; jiné regrese x̂/ŷ. Stabilnější výpočet centrovanými a škálovanými daty. SD neukazuje stránky REG.
- f5e5973: změna výpočtového režimu a typu regrese vyčistí statistická data, při volbě REG také A–F/X/Y dle návodu; M zůstává.
- 109/109 regresních kontrol, včetně všech šesti vážených regresí, příkladů SD/lineární a kvadratické regrese z návodu Casio, editace četnosti a dvojice, přidání DT a mazání CL. Simulované klávesové testy; ne skutečný prohlížeč. PWA cache v85.
- Zbývá: statistické veličiny uvnitř obecných výrazů (např. r² bez mezivýsledku), přesná pravidla Data Full a omezení paměti fyzického Casio, ověření všech klávesových sekvencí v prohlížeči. Dále DMS/DRG, procenta, formát a Bernio Teacher (bez zásahu do živého serveru).

## Další etapa – statistické výrazy, DRG/DMS, procenta a formát

- aa226dc: S-SUM/S-VAR vkládají atomické tokeny přímo do výrazu; statistické hodnoty jsou vyhodnoceny při výpočtu, predikce x̂/ŷ jsou postfixové. DEL a šipky přeskočí celou značku. Ověřeno na součtech, průměru, r², koeficientu C a predikcích.
- DMS převádí konkrétní sexagesimální hodnotu, nikoliv celý výsledek; DRG explicitní značky stupňů/radiánů/gradiánů mají lokální postfixovou konverzi do zvoleného režimu. Příklady Casio 2°20′30″+0°39′30″, 12°34′56″×3.45, 4.25 rad → Deg. Přesná pravidla zobrazení DMS u všech kombinací a klávesové sekvence na fyzickém MS ještě ověřit.
- Procenta: A×B%, A÷B%, A+B%, A−B% podle tabulky Casio; následné +/− u A×B% provádí přirážku/slevu. Opakované = ponechá již zobrazený procentní výsledek. Zohlednění znaménka a exponentu při hledání operátoru.
- Formát: NORM 1 není omezen na dvě desetinná místa, FIX půlky zaokrouhluje desetinně, SCI nuly zachovávají počet míst; DMS a zlomky nejsou přepisovány globálním limitem číslic. Úplná kontrola vizuálního formátu a okrajových hodnot zbývá.
- 138/138 regresních kontrol, včetně 29 nových. Testováno v JS/V8 a izolované obsluze kláves; bez reálného telefonu a živého serveru. SW v86. Zbývá kompletní kontrola prohlížeče, přesnost a hraniční případy, paměť a Bernio Teacher (zejména stávající dvojité definice startKeepAwake/stopKeepAwake, které je nutné opravit a otestovat izolovaně).
- Referenční návod: https://support.casio.com/global/en/calc/manual/fx-82MS_85MS_220PLUS_300MS_300MSB_350MS_en/basic_calculations/percent_calculations.html ; https://support.casio.com/global/en/calc/manual/fx-82MS_85MS_220PLUS_300MS_350MS_en/function_calculations/angle_unit_conversion.html ; https://support.casio.com/global/en/calc/manual/fx-82MS_85MS_220PLUS_300MS_350MS_en/basic_calculations/degree_calculations/sexagesimal.html

## Další etapa – Bernio Teacher a bezpečný lifecycle PWA

- ac3759b: odstraněny duplicitní a rekurzivní startKeepAwake/stopKeepAwake, nahrazeno nativním Screen Wake Lock API. Pokud prohlížeč API nepodporuje nebo odmítne, aplikace neslibuje udržení displeje; platí nastavení OS. Přeneseny prověřené části START skeneru z Bernio 2, validace QR, ochrana proti paralelnímu připojení, kontrola platnosti a sdíleného použitého tokenu. END QR není přijímán, stejně jako v Bernio 2. Stávající endpoint a formát join/event/beat zachovány.
- Heartbeat ihned po úspěšném vstupu do místnosti, dále jednou za sekundu; při porušení pravidel se zastaví a odesílá událost s důvodem a locked=true (při offline nelze garantovat doručení). Blokace při skrytí stránky, pagehide, offline, změně viewportu či odchodu z fullscreen; kalkulační vstupy blokovány i přes PC klávesnici při zámku, skenování a připojování. Před startem vyčištěny A–F/X/Y/M, Ans, SD/REG, historie a vícenásobné výrazy; obnoveny výchozí režimy. Potvrzení připnutí je uživatelské, web jej neumí spolehlivě ověřit ani vynutit.
- a59d9fc/1c4b6bf: při zkoušce či připojování se nesmí vyvolat aktualizační reload. SW v87 už neaktivuje novou verzi automaticky při install; aktivace čeká na běžný lifecycle nebo tlačítko Aktualizovat mimo zkoušku. Opravena rovněž URL registrace SW.
- 138/138 regresních výpočetních testů, 32/32 simulací protokolu a 9/9 izolovaných kontrol resetu a Wake Lock; dohromady 179 kontrol. Bez skutečných serverových záznamů, kamery a prohlížeče; PWA lifecycle ověřen kontrolou kódu, ne na zařízení. Zbývá reálný mobil/PC, kamera, iOS Wake Lock, aktualizace a offline, komplexní klávesový audit a krajní případy výpočtů proti návodu. Bernio 2/3 beze změny.


## Další etapa – numerické hranice a parser

- 24c7a73 / 218f7c16: kontrola arity funkcí a operandů, nulový počet argumentů Ran#, skutečně tříciferné náhodné desetinné hodnoty, ochrana před přetečením a podtečením, neplatným mezivýsledkem, 0^0, zápornými základy s lichou reciprokou mocninou, neplatnými argumenty inverzní a hyperbolické goniometrie, omezení nPr/nCr a bezpečný konec jejich smyček. Trigonometrie již nezahazuje nenulové malé hodnoty; přesné kvadranty a meze dle návodu. SW v88.
- 641/641 izolovaných testů výpočetního jádra (600 generovaných jednoduchých aritmetických a kombinačních příkladů + 41 ručně zvolených mezních/regresních). Syntaxe všech inline JS bloků ověřena. Původních 179 kontrol UI/lifecycle z předchozí etapy nebylo v této etapě znovu spuštěno. Nejde o úplnou shodu desetinné aritmetiky s Casio ani o test v reálném prohlížeči; audit SHIFT/ALPHA a fyzických zařízení stále zbývá.
- Reference: https://support.casio.com/global/en/calc/manual/fx-82MS_85MS_220PLUS_300MS_350MS_en/technical_informatoin/calculation_ranges/function_calculation.html


## Další etapa – SHIFT/ALPHA, paměť a klávesové sekvence

- 90734a8 / aa54f38: sjednocen dispatcher dotyku a kláves PC, vzájemně výlučné SHIFT a ALPHA, zrušení čekajícího STO/RCL při nesouvisející klávese. F2 = SHIFT, F3 = ALPHA; při aktivním ALPHA/STO/RCL lze zadat A–F/X/Y/M přímo z PC klávesnice. Běžné zkratky prohlížeče Ctrl/Alt/Meta se nezachytávají. RCL zachovává rozepsaný výraz; samostatný STO/RCL ponechá jako platný výraz název proměnné namísto neparsovatelného šipkového zápisu. Vyčištěn opakovací kontext paměti.
- nCr/nPr a obecná odmocnina používají vlastní infixové tokeny; lze použít i Ans, závorky a proměnné, odstraněna kolize ALPHA C a nCr. Ran# se vkládá jako funkce a vyhodnocuje až při =; Rnd zaokrouhluje desetinné půlky i záporné hodnoty dle FIX/SCI/NORM. SW v89.
- 21/21 cílených parserových kontrol a 50/50 izolovaných posloupností tlačítek včetně všech devíti pamětí, kombinací SHIFT/ALPHA/HYP, kombinatoriky, odmocniny a Rnd. Testován skutečný registrovaný JS handler s mock DOM, nikoli fyzický prohlížeč, klávesové DOM události ani kamera/server. 641 předchozích testů nebylo opakováno; starší testy s textovými nCr/nPr tokeny je nutné aktualizovat na ᴄ/ᴘ. Zbývá plný průchod všech tlačítek a reálné zařízení. Bernio 2/3 beze změny.


## Následná cílená kontrola Rnd

- f69bcba: opraven FIX s velkými konečnými hodnotami, kde převod zaokrouhleného čísla na řetězec s exponentem vytvářel neplatný dvojitý exponent (např. Rnd(1E30) při FIX 2). 20/20 izolovaných testů Rnd přes parser, včetně velkých hodnot, záporných půlek, nul, SCI a NORM. Syntaxe inline JS ověřena. SW v90. Ostatní předchozí testy nebyly opakovány. Stále zbývá úplný průchod UI a reálné mobilní/PC zařízení, kamera a serverový test zkoušky, ověření instalace/offline aktualizací a shody s fyzickým Casio. Bernio 2/3 beze změny.
