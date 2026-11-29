# Bernio 82 CE X — samostatná vývojová varianta

Referenční model: Casio fx-82CE X, nikoli fx-991CE X ani fx-82CW.
Oficiální český manuál: https://wes.casio.com/manual/cs/fx82cex/
Specifikace: https://www.casio.com/europe/scientific-calculators/product.FX-82CEX/
Zdroj kopie: index.html původní aplikace, blob 35cdae4533091e978cd392aa911d691853dfc807.

## Zásady
- Neměnit produkční index.html, manifest, sw.js ani rozcestník.
- Nepřipojovat testovací kopii k produkční zkouškové službě. Zkouškový režim není součástí tohoto emulátoru.
- Nastavení ukládat odděleně pod bernio82.test.*.
- Nedokončené funkce neoznačovat za hotové. Nezaručovat shodu výsledků bez testování.
- Při každém kroku kontrolovat výpočetní jádro, klávesové sekvence a rozložení na mobilu.

## Stav a plán
- [x] Samostatná kopie, oddělení lokálních dat, vypnutí registrace původního service workeru a vstupu do zkouškového režimu.
- [x] První rozložení 47 tlačítek ve správných řadách podle fotografie; české tg a desetinná čárka. Ještě ověřit vizuální detaily proti zařízení.
- [x] Základní adaptace SHIFT/ALPHA, MENU, OPTN, STO/RECALL, S⇔D, ON/OFF, kombinací a permutací. Ověřit každou sekvenci v prohlížeči.
- [x] První vnořitelné šablony zlomků, kurzor nahoru/dolů/vlevo/vpravo a základní mazání; přesná racionální aritmetika a součty odmocnin s omezeným rozsahem.
- [x] Syntaktická kontrola všech skriptů a devět testů výpočetního jádra.
- [ ] Vizuální a dotyková kontrola skutečného mobilního rozhraní (zatím neprovedena).
- [ ] Dokončit editor smíšených zlomků, odmocnin, obecného logaritmu, exponentů a kurzoru v šablonách.
- [ ] Rozšířit přesné výsledky: π, přesné trigonometrické hodnoty, racionalizace složitějších jmenovatelů, přesný Ans a pravidla přechodu na desetinný výstup.
- [ ] Sjednotit ikony, indikátory, historii výpočtů, chyby a chování při opakovaném =.
- [ ] Dokončit MENU/SETUP/OPTN včetně pořadí, všech nastavení, úhlových jednotek, formátu čísel, statistik, formátů vstupu a výstupu, resetu a perzistence.
- [ ] Statistický editor jako tabulka, frekvence, všechny regrese, menu statistických výsledků; stávající SD/REG je prozatím původní režim Bernio.
- [ ] Tabulka hodnot f(x), g(x), začátek, konec, krok, navigace v tabulce.
- [ ] CONST/CONV podle seznamu v manuálu, FACT, RanInt, INS/UNDO, posuny ENG, úplný RESET, QR.
- [ ] Přesně ověřit všechny popisky, zvláštní funkce, jejich limity a všechny kombinace SHIFT/ALPHA.
- [ ] Vlastní manifest, service worker s oddělenou cache a offline test; až po funkční kontrole.
- [ ] Porovnávací testy se skutečnou fyzickou fx-82CE X, teprve poté případné přidání do rozcestníku.

## Výsledky provedených testů jádra
Testy byly spuštěny nad JavaScriptem ze souboru, nikoli v prohlížeči. Všechny prošly při commitu b21a8f408224b263ceb292a3e2eabee07077e65a.

| Vstup | Očekávaný výsledek |
|---|---|
| 1/3 + 1/6 | 1/2 |
| 3√3/2 + √2/3 | (9√3+2√2)/6 |
| √8 | 2√2 |
| −2² | −4 |
| 2^(−2) | 1/4 |
| 5 nCr 2 | 10 |
| log₂(8) | 3 |
| sin(30°) | 0,5 numericky |
| 2(3+4) | 14 |

Další akceptační testy v uživatelském rozhraní: zadat zlomek pomocí tlačítka a šipek, převést S⇔D a zpět, ověřit SHIFT MENU → Úhlová jednotka, uložit číslo do A a vyvolat jej, vyzkoušet editaci po výsledku, vypnutí/zapnutí, chybu dělení nulou, zobrazení na telefonu a nezávislost uložených nastavení. Nejde o potvrzení, že tyto testy již prošly.

## Vývojový deník – pokračování 29. 11. 2026

**Stav: implementační průchod 2–6, nikoli hotová emulace.** Původní aplikace se nemění. Každý krok je samostatný commit.

| Etapa | Stav | Commit / testy |
|---|---|---|
| 1. Izolovaná kopie a klávesnice | základ hotový | původní dva commity |
| 2. Matematický editor | implementováno 8 druhů šablon; dotykový test a řádkové režimy zbývají | 1da5a5f – 12 výpočetních testů + odmítnutí prázdného pole |
| 3. Přesné výsledky | racionální výsledky, jednoduché násobky π, standardní úhly, jednoduché usměrnění, přesný Ans | b7fc221 – 12 testů |
| 4. Historie, UNDO, INS | základ implementován; INS je zatím přepnutí vkládání/přepisu, vyžaduje porovnání s fyzickým modelem | 89c2819 – 4 testy stavu |
| 5. SETUP | dva matematické formáty, úhlová jednotka, formát čísel, zlomky, uložení voleb; zbývají řádkové formáty, jazyky a některá nastavení | be11c67 – 5 testů stavu včetně resetu |
| 6. FACT, RanInt, ENG, RESET | základ funkční; ověřit limity a klávesové sekvence na zařízení | e8ea382, be11c67 – 11 testů funkcí |
| 7. CONST/CONV | další krok: 47 konstant, 38 převodů podle CE manuálu | čeká |
| 8. Statistika | editor, četnosti, všechny typy regresí | čeká |
| 9. Tabulka hodnot | f(x), g(x), rozsah, krok, editace x | čeká |
| 10. PWA a QR | vlastní manifest, cache a kompatibilní QR | čeká |
| 11. Porovnání s kalkulátorem | test v prohlížeči, Android, fyzické zařízení | čeká |

### Regresní testy

Soubor `tests.cjs` umožňuje opakovat testy výpočetního jádra příkazem `node tests.cjs` v této složce. Syntaktická kontrola skriptů, dílčí testy a závěrečný průchod 20 výpočtů nad nejnovější verzí proběhly v JS prostředí. Nejde o potvrzení spuštění v mobilním prohlížeči. Testovací skript byl syntakticky ověřen; celý Node runner zatím nebyl spuštěn v Node.

### Známé mezery a další pořadí

1. Ověřit současné ovládání v reálném prohlížeči (zejména šablony, historie, stavové indikátory, S⇔D, ENG, RESET). Opravit nalezené regrese před přidáváním dalšího rozsahu.
2. Dokončit příkazy CONST/CONV: přesné skupiny, čísla a symboly podle českého PDF návodu https://dwn.alza.cz/manual/137218. V české distribuci jsou tyto funkce uvedeny; evropská produktová stránka uvádí odlišný počet funkcí, proto má přednost CE návod a klávesnice.
3. Dokončit více výrazů oddělených dvojtečkou, řádkové režimy a přesné výsledky mimo současný omezený symbolický rozsah (např. π² není dosud symbolicky podporováno).
4. Statistický editor a funkční tabulka; teprve poté QR, PWA a porovnání s fyzickou kalkulačkou. Neoznačovat vývojové zástupné položky jako hotové.
