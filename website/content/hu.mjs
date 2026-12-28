import { email, provider } from "../src/site.mjs";

const mail = `<a href="mailto:${email}">${email}</a>`;
const place = "Bécs, Ausztria";

export default {
  lang: "hu",
  name: "Magyar",
  nav: { language: "Nyelv", home: "Kezdőlap" },
  place,
  footer: { privacy: "Adatvédelem", terms: "Felhasználási feltételek", support: "Segítség" },
  updated: "Utolsó módosítás:",
  time: "{h} ó {m} p",
  drinks: {
    water: "Víz",
    juice: "Gyümölcslé",
    dairy: "Tej",
    tea: "Tea",
    soda: "Üdítő",
    coffee: "Kávé",
    energyDrink: "Energiaital",
    beer: "Sör",
    cocktail: "Koktél",
    wine: "Bor",
    spirit: "Rövidital",
  },
  home: {
    title: "Drinky: víz- és italszámláló iPhone-ra és iPadre",
    description:
      "A Drinky számolja, mit iszol, a víztől a borig, megmutatja, hol tartasz a napi céloddal, és megbecsüli, mikor leszel újra józan. Ingyenes és reklámmentes.",
    heading: "Kövesd, mit iszol!",
    lead: "A víz tölti a poharat. A kávé is segít egy kicsit. A sör meg elvesz belőle. A Drinky számolja, és megbecsüli, mikor leszel újra józan.",
    badge: "Drinky letöltése az App Store-ból",
    glass: "Mosolygó pohár víz",
    goal: "a napi célból",
    sober: "mire kijózanodsz",
    try: "Na, igyál valamit:",
    reset: "Elölről",
    note: "Az app képletével, 75\u00a0kilóra számolva.",
    screen: "A Drinky kezdőlapja egy pohárral, ami a nap során megtelik",
    worthHeading: "Nem minden korty ér ugyanannyit",
    fills: "Tölti a poharad",
    fillsText: "Az ital ennyi része számít bele a napi célodba.",
    drains: "Üríti a poharad",
    drainsText:
      "Az alkohol miatt vizet veszít a tested. Ennyit vonunk le érte.",
    factsHeading: "Jó tudni",
    facts: [
      ["Ingyenes", "Nincs benne reklám, előfizetés vagy követés."],
      [
        "Fiók nélkül is megy",
        "Ilyenkor az italaid a telefonodon maradnak. Akkor jelentkezz be, ha a többi eszközödön is látni szeretnéd őket.",
      ],
      ["Apple Egészség", "Ha megengeded, a megivott víz ott is megjelenik."],
      [
        "Rád szabott cél",
        "A súlyodból és abból számoljuk, mennyit sportolsz.",
      ],
      ["iPhone és iPad", "Magyarul, angolul és németül."],
    ],
    warning:
      "A kijózanodás ideje csak durva becslés. Soha ne ez alapján döntsd el, hogy vezethetsz-e.",
  },
  support: {
    title: "Segítség",
    description: "Segítség a Drinkyhez: kérdések, válaszok és elérhetőség.",
    intro: `Valami nem működik, vagy van egy ötleted? Írj a ${mail} címre! Általában két napon belül válaszolunk.`,
    items: [
      [
        "Elfelejtettem a jelszavam",
        "<p>Az appban nyisd meg jobb fent a menüt, majd a <b>Fiók</b>, azon belül az <b>Elfelejtett jelszó</b> pontot. Küldünk egy linket, amivel újat adhatsz meg. Ha nem jön semmi, nézd meg a spam mappát is.</p>",
      ],
      [
        "Kell hozzá fiók?",
        "<p>Nem. Fiók nélkül minden a telefonodon marad. Fiókkal az italaid és a beállításaid a többi eszközödön vagy egy új telefonon is meglesznek.</p>",
      ],
      [
        "Hogyan törlök egy italt?",
        "<p>Nyisd meg az <b>Előzményeket</b>, és koppints az ital melletti piros kukára.</p>",
      ],
      [
        "Hogyan számoljátok, mikor leszek józan?",
        "<p>A Drinky az italaid mennyiségéből és erősségéből, a súlyodból és a nemedből számol egy átlagot a Widmark-képlettel. A testednek ennél több idő is kellhet. A számláló nem azt jelenti, hogy nulla a véralkoholszinted, ezért soha ne ez alapján döntsd el, hogy vezethetsz-e.</p>",
      ],
      [
        "Miért csökken a százalék, ha sört iszom?",
        "<p>Az alkohol miatt több vizet veszít a tested. A Drinky nagyjából annyit von le, amennyit pluszban innod kellene, hogy pótold.</p>",
      ],
      [
        "Mit csinál a Drinky az Apple Egészség appban?",
        "<p>Ha megengeded, oda is elmenti a beírt vizet, és ki is veszi onnan, ha a Drinkyben törlöd. Más italt nem ment el. Az engedélyt bármikor visszavonhatod az iPhone beállításaiban.</p>",
      ],
      [
        "Hogyan törlöm a fiókomat?",
        `<p>Nyisd meg a menüt, majd a <b>Fiók</b>, azon belül a <b>Fiók törlése</b> pontot. Ezzel a szerverünkről is törlődnek az adataid. Ha nem tudsz belépni az appba, írj a fiókod e-mail-címéről a ${mail} címre.</p>`,
      ],
    ],
  },
  privacy: {
    title: "Adatvédelmi tájékoztató",
    description:
      "Milyen adatokat használ a Drinky, hol tárolja őket, és hogyan törölheted őket.",
    intro: [
      "A Drinkyben nincs reklám, nincs külső elemzőszolgáltatás és nincs követés. Nem adunk el adatot, és nem is keresünk vele pénzt.",
      "Fiók nélkül az italaid és a profilod a telefonodon maradnak. Ha van fiókod, egy másolat az EU-ban lévő szerverünkre is felkerül, hogy minden eszközödön meglegyen. Az appban bármikor törölheted.",
    ],
    sections: [
      [
        "who",
        "Ki felel az adataidért",
        `<p>A Drinkyt ${provider} (${place}) készíti, és ő felel az adataidért (ő az adatkezelő). Ha adatvédelmi kérdésed van, írj a ${mail} címre.</p>`,
      ],
      [
        "data",
        "Milyen adatokat használunk, és mire",
        `<h3>A profilod</h3>
<p>Név, nem, testsúly, milyen gyakran sportolsz, a mértékegységeid és az ezekből számolt napi cél. Ezekből számoljuk ki a célodat és azt, mikor leszel józan.</p>
<h3>Az italaid</h3>
<p>Mit ittál, mennyit és mikor. Ezt látod az előzményeknél és a statisztikákban.</p>
<h3>A fiókod, ha létrehozol egyet</h3>
<p>Az e-mail-címed és egy jelszó, vagy az Apple-bejelentkezésed. A jelszót csak védett formában tároljuk, amit senki nem tud elolvasni, mi sem. Az Apple-től a nevedet és az e-mail-címedet kapjuk meg, és a valódi címedet el is rejtheted.</p>
<p>Azt is tároljuk, hogy a fiókod mikor szinkronizált először, és melyik napon nyitottad meg utoljára az appot. Ebből és a rögzített italokból az összes fiókra együtt számoljuk ki, hányan használják a Drinkyt, és mit rögzítenek. Csak az összesített számokat nézzük, egyes embereket soha.</p>
<h3>Technikai adatok</h3>
<p>Amikor az app vagy ez a weboldal az internetre csatlakozik, az IP-címed és néhány adat az eszközödről is átmegy, például a rendszer verziója. Ez a kapcsolathoz kell, és segít kivédeni a támadásokat. Nem készítünk belőle profilt rólad.</p>
<h3>A nekünk írt e-mailek</h3>
<p>Ha írsz nekünk, a címedet és az üzenetedet arra használjuk, hogy válaszoljunk. Az e-mailedet a Cloudflare továbbítja a Google-nél lévő postafiókunkba (Gmail).</p>
<p>Te döntöd el, mit adsz meg. Testsúly nélkül például egyszerűen nem tudunk célt számolni neked.</p>`,
      ],
      [
        "health",
        "Apple Egészség",
        `<p>Ha megengeded, a Drinky a beírt vizet az Apple Egészség appba is elmenti. Onnan csak a vízbejegyzéseket olvassa, és azt is csak azért, hogy megtalálja és kivegye, amit a Drinkyben törölsz. Az Apple Egészség adatait nem küldjük el a telefonodról, és soha nem használjuk reklámra. Az engedélyt bármikor visszavonhatod az iPhone beállításaiban.</p>`,
      ],
      [
        "legal-basis",
        "Mi alapján tehetjük ezt",
        `<p>A fiókod adatait azért használjuk, hogy megkapd, amiért regisztráltál (GDPR 6. cikk (1) bekezdés b) pont). A testsúlyod, a nemed és az italaid, főleg az alkoholosak, az egészségedről is elárulhatnak valamit. Ezeket csak a kifejezett hozzájárulásoddal tároljuk a szerverünkön, amit az appban adsz meg, amikor bejelentkezel vagy regisztrálsz (GDPR 9. cikk (2) bekezdés a) pont). A hozzájárulást bármikor visszavonhatod, ha törlöd a fiókodat; ami addig történt, az jogszerű marad. A technikai adatokat azért használjuk, mert jogos érdekünk, hogy a szolgáltatás biztonságos legyen és működjön (GDPR 6. cikk (1) bekezdés f) pont). Ugyanez igaz arra is, amikor az e-mailjeidre válaszolunk.</p>`,
      ],
      [
        "where",
        "Hol vannak az adataid, és ki segít nekünk",
        `<p>Csak azoknak a cégeknek adunk át adatot, amelyek nélkül a Drinky nem működne. Ők is csak erre használhatják, és ugyanolyan jól kell védeniük, mint nekünk:</p>
<ul>
<li>A <b>Cloudflare</b> működteti a szerverünket és ezt a weboldalt. Az italaid és a profilod egy EU-ban lévő adatbázisban vannak, véletlenszerű azonosítóval, a neved és az e-mail-címed nélkül.</li>
<li>A <b>Google</b> működteti a bejelentkezést (Firebase Authentication). Itt van az e-mail-címed, a neved és a védett jelszavad. Az 1.7-es verzióig a Drinky az italokat és a profilt is a Google-nél tárolta, egy EU-ban lévő adatbázisban (Cloud Firestore). Ez a másolat addig marad ott, amíg nem törlöd a fiókodat. Az app ezenkívül időnként megkérdezi a Google egyik szerverét, hogy van-e internetkapcsolat. Ilyenkor nem küldünk rólad adatot, de a Google látja az IP-címedet.</li>
<li>Az <b>Apple</b> működteti az App Store-t, az Apple-bejelentkezést és az Apple Egészséget, és ezekért ő maga felel.</li>
</ul>
<p>A Google és a Cloudflare az USA-ban is kezelhet adatokat, például bejelentkezéskor. Mindkettő részt vesz az EU–USA adatvédelmi keretben (Data Privacy Framework), amelyet az Európai Bizottság megfelelő védelemnek tart.</p>
<p>Ezen kívül csak akkor adunk ki adatot, ha törvény kötelez rá.</p>`,
      ],
      [
        "how-long",
        "Meddig tartjuk meg",
        `<ul>
<li><b>A telefonodon:</b> amíg le nem törlöd az appot. Ami az Apple Egészségben van, az ott marad, amíg ott nem törlöd.</li>
<li><b>A szerverünkön:</b> amíg nem törlöd a fiókodat. Ha egy italt törlesz, egy üres bejegyzés marad utána, hogy egy másik eszközről ne kerüljön vissza.</li>
<li><b>Miután törölted a fiókodat:</b> az adataid azonnal törlődnek a szerverünkről, és 7 napon belül a biztonsági mentésekből is. A véletlenszerű azonosítót és a törlés idejét még egy ideig megőrizzük, hogy egy másik telefon ne tölthesse fel újra az adatokat. A Google 180 napon belül törli a bejelentkezési adatokat a biztonsági mentéseiből.</li>
<li><b>Az e-maileket:</b> amíg meg nem oldjuk a kérdésedet, és már nincs rájuk szükség.</li>
</ul>`,
      ],
      [
        "delete",
        "Az adataid törlése",
        `<p>Az appban nyisd meg a menüt, majd a <b>Fiók</b>, azon belül a <b>Fiók törlése</b> pontot. Előtte frissítsd az appot: az 1.7-es és régebbi verziók nem ismerik az új szerverünket, ezért az ottani másolatot nem tudják törölni. Ha nem tudsz belépni az appba, írj a fiókod e-mail-címéről a ${mail} címre, és elintézzük.</p>`,
      ],
      [
        "rights",
        "A jogaid",
        `<p>Megkérdezheted, milyen adataid vannak nálunk, kérhetsz róluk másolatot, és kérheted, hogy javítsuk, töröljük vagy korlátozzuk őket. Tiltakozhatsz a használatuk ellen, és visszavonhatod a hozzájárulásodat. Elég egy e-mail a ${mail} címre.</p>
<p>Ha szerinted valamit rosszul csinálunk, panaszt is tehetsz egy adatvédelmi hatóságnál, például ott, ahol élsz. Ránk nézve az <a href="https://www.dsb.gv.at/">osztrák adatvédelmi hatóság</a> az illetékes.</p>`,
      ],
      [
        "age",
        "Gyerekek és fiatalok",
        `<p>Fiókot 16 éves kortól lehet létrehozni. Ha fiatalabb vagy, kell hozzá az egyik szülőd engedélye. Ha a gyerekednek az engedélyed nélkül van fiókja, írj nekünk, és töröljük.</p>`,
      ],
      [
        "website",
        "Ez a weboldal",
        `<p>A drinky.party nem használ sütiket, nem számolja a látogatókat, és semmit nem tölt be más cégek oldalairól. Az App Store-linkek az Apple oldalára visznek.</p>`,
      ],
      [
        "changes",
        "Változások",
        `<p>Ha valami változik a Drinkyben, frissítjük ezt az oldalt és a fenti dátumot. Ha van fiókod, a fontos változásokról e-mailben is szólunk.</p>`,
      ],
    ],
  },
  terms: {
    title: "Felhasználási feltételek",
    description: "A Drinky használatának szabályai, röviden és érthetően.",
    intro: [
      `Ezek a feltételek közted és ${provider}, a Drinky készítője („mi”) között érvényesek. Az appra, a fiókodra és erre a weboldalra vonatkoznak. Ha használod a Drinkyt, elfogadod őket.`,
    ],
    sections: [
      [
        "estimates",
        "A Drinky becsül, nem mér",
        `<p><b>Soha ne vezess ittasan!</b> A kijózanodás ideje egy átlag, amit abból számolunk, amit beírsz. Akár órákkal is tévedhet. Ne ez alapján döntsd el, hogy vezethetsz-e, dolgozhatsz-e, kezelhetsz-e gépeket vagy bevehetsz-e egy gyógyszert.</p>
<p>A napi cél is csak ökölszabály, nem orvosi tanács. Ha várandós vagy beteg vagy, gyógyszert szedsz, vagy az orvosod megmondta, mennyit igyál, akkor rá hallgass, ne a Drinkyre.</p>`,
      ],
      [
        "alcohol",
        "Alkohol",
        `<p>A Drinky abban segít, hogy lásd, mit iszol. Nem az a célja, hogy alkoholra biztasson. Az alkoholos italok azoknak valók, akik a lakóhelyükön már elég idősek hozzá.</p>`,
      ],
      [
        "price",
        "Mennyibe kerül",
        `<p>Semmibe. Nincs benne reklám, nincs előfizetés, és az appban nincs mit megvenni. Az internetkapcsolatért a szolgáltatód kérhet pénzt.</p>`,
      ],
      [
        "account",
        "A fiókod",
        `<p>A Drinkyt fiók nélkül is használhatod. Ha létrehozol egyet, legalább 16 évesnek kell lenned, vagy kell hozzá az egyik szülőd engedélye, és a saját e-mail-címedet kell megadnod. A jelszavadat ne add meg másnak. A fiókodat bármikor törölheted az appban.</p>`,
      ],
      [
        "data",
        "Az adataid",
        `<p>Amit beírsz, az a tiéd. Hogy mi történik vele, azt az <a href="{privacy}">adatvédelmi tájékoztatóban</a> olvashatod.</p>`,
      ],
      [
        "rules",
        "Mit nem szabad",
        `<p>Ne lépj be más fiókjába, ne támadd és ne terheld túl a szerverünket, és ne másold vagy áruld a Drinkyt. Az app, a neve és a mosolygó pohár ${provider} tulajdona. Ha valaki súlyosan megszegi ezeket a szabályokat, letilthatjuk a fiókját.</p>`,
      ],
      [
        "availability",
        "Ha valami nem működik",
        `<p>A Drinky egy kicsi, ingyenes projekt. Igyekszünk, de nem ígérhetjük, hogy mindig hibátlanul fut, vagy hogy minden funkció megmarad. Ha egyszer leállítjuk, időben szólunk itt, az oldalon.</p>`,
      ],
      [
        "liability",
        "Felelősség",
        `<p>Teljes mértékben felelünk azért a kárért, amit szándékosan vagy súlyos gondatlansággal okozunk, az életben, testi épségben vagy egészségben okozott kárért, és mindenhol, ahol a törvény nem enged korlátozást. Enyhe gondatlanságnál csak akkor felelünk, ha lényeges kötelességünket szegjük meg, és csak a jellemző, előre látható kárért. A fogyasztói jogaid megmaradnak.</p>`,
      ],
      [
        "apple",
        "Apple",
        `<p>A Drinkyt az App Store-ból kapod, ezért magára az appra az <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple általános licencszerződése</a> is érvényes. Az Apple nem felel a Drinkyért, és nem is ad hozzá segítséget. Ha segítség kell, <a href="{support}">írj nekünk</a>.</p>`,
      ],
      [
        "changes",
        "Ha változnak a feltételek",
        `<p>A fontos változásokat itt jelentjük be, mielőtt életbe lépnek, és ha van fiókod, e-mailben is szólunk. Ha nem értesz egyet velük, törölheted a fiókodat, és abbahagyhatod a Drinky használatát.</p>`,
      ],
      [
        "law",
        "Melyik ország joga érvényes",
        `<p>Az osztrák jog érvényes. Fogyasztóként emellett a saját országod törvényei is védenek, és ott is bírósághoz fordulhatsz. Ha valamelyik feltétel érvénytelen, a többi attól még érvényes marad.</p>`,
      ],
      ["contact", "Kapcsolat", `<p>${provider}, ${place}<br>${mail}</p>`],
    ],
  },
  notFound: "Ez a pohár üres.",
};
