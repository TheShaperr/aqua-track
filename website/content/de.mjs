import { email, provider } from "../src/site.mjs";

const mail = `<a href="mailto:${email}">${email}</a>`;
const place = "Wien, Österreich";

export default {
  lang: "de",
  name: "Deutsch",
  nav: { language: "Sprache", home: "Startseite" },
  place,
  footer: { privacy: "Datenschutz", terms: "Nutzungsbedingungen", support: "Hilfe" },
  updated: "Letzte Änderung:",
  time: "{h} Std {m} Min",
  drinks: {
    water: "Wasser",
    juice: "Saft",
    dairy: "Milch",
    tea: "Tee",
    soda: "Softdrink",
    coffee: "Kaffee",
    energyDrink: "Energydrink",
    beer: "Bier",
    cocktail: "Cocktail",
    wine: "Wein",
    spirit: "Schnaps",
  },
  home: {
    title: "Drinky: Wasser- und Getränketracker für iPhone und iPad",
    description:
      "Drinky zählt mit, was du trinkst, von Wasser bis Wein, zeigt dir, wie nah du an deinem Tagesziel bist, und schätzt, wann du wieder nüchtern bist. Kostenlos und ohne Werbung.",
    heading: "Behalte im Blick, was du trinkst!",
    lead: "Wasser füllt das Glas. Kaffee hilft ein bisschen. Bier nimmt wieder was weg. Drinky zählt mit und schätzt, wann du wieder nüchtern bist.",
    badge: "Drinky im App Store laden",
    glass: "Lächelndes Wasserglas",
    goal: "vom Tagesziel",
    sober: "bis nüchtern",
    try: "Na los, trink was:",
    reset: "Von vorne",
    note: "Gerechnet wie in der App, für jemanden mit 75\u00a0kg.",
    screen: "Startseite von Drinky mit einem Glas, das sich im Laufe des Tages füllt",
    worthHeading: "Nicht jeder Schluck zählt gleich viel",
    fills: "Füllt dein Glas",
    fillsText: "So viel vom Getränk zählt für dein Tagesziel.",
    drains: "Leert dein Glas",
    drainsText:
      "Durch Alkohol verliert dein Körper Wasser. So viel wird dir wieder abgezogen.",
    factsHeading: "Gut zu wissen",
    facts: [
      ["Kostenlos", "Keine Werbung, kein Abo, kein Tracking."],
      [
        "Geht ohne Konto",
        "Dann bleiben deine Getränke auf deinem Handy. Melde dich an, wenn du sie auch auf deinen anderen Geräten haben willst.",
      ],
      ["Apple Health", "Wenn du es erlaubst, landet dein Wasser auch dort."],
      [
        "Ein Ziel, das zu dir passt",
        "Berechnet aus deinem Gewicht und danach, wie viel Sport du machst.",
      ],
      ["iPhone und iPad", "Auf Deutsch, Englisch und Ungarisch."],
    ],
    warning:
      "Die Zeit bis nüchtern ist nur grob geschätzt. Entscheide nie danach, ob du noch fahren kannst.",
  },
  support: {
    title: "Hilfe",
    description: "Hilfe zu Drinky: Fragen, Antworten und wie du uns erreichst.",
    intro: `Etwas geht nicht oder du hast eine Idee? Schreib an ${mail}. Wir antworten meistens innerhalb von zwei Tagen.`,
    items: [
      [
        "Ich habe mein Passwort vergessen",
        "<p>Öffne in der App rechts oben das Menü, dann <b>Konto</b> und <b>Passwort vergessen</b>. Wir schicken dir einen Link für ein neues. Kommt nichts an, schau auch im Spam-Ordner nach.</p>",
      ],
      [
        "Brauche ich ein Konto?",
        "<p>Nein. Ohne Konto bleibt alles auf deinem Handy. Mit Konto hast du deine Getränke und Einstellungen auch auf deinen anderen Geräten oder auf einem neuen Handy.</p>",
      ],
      [
        "Wie lösche ich ein Getränk?",
        "<p>Öffne den <b>Verlauf</b> und tippe neben dem Getränk auf den roten Mülleimer.</p>",
      ],
      [
        "Wie wird die Zeit bis nüchtern berechnet?",
        "<p>Drinky nimmt Menge und Stärke deiner Getränke, dein Gewicht und dein Geschlecht und rechnet mit der Widmark-Formel einen Durchschnitt aus. Dein Körper kann länger brauchen. Die Anzeige heißt nicht, dass du wirklich null Promille hast. Entscheide also nie danach, ob du noch fahren kannst.</p>",
      ],
      [
        "Warum sinkt meine Prozentzahl durch Bier?",
        "<p>Durch Alkohol verliert dein Körper mehr Wasser. Drinky zieht ungefähr so viel ab, wie du trinken müsstest, um das auszugleichen.</p>",
      ],
      [
        "Was macht Drinky mit Apple Health?",
        "<p>Wenn du es erlaubst, speichert Drinky dort das Wasser, das du einträgst, und entfernt es wieder, wenn du es in Drinky löschst. Andere Getränke werden nicht gespeichert. Du kannst die Erlaubnis jederzeit in den Einstellungen deines iPhones zurücknehmen.</p>",
      ],
      [
        "Wie lösche ich mein Konto?",
        `<p>Öffne das Menü, dann <b>Konto</b> und <b>Konto löschen</b>. Damit werden auch deine Daten auf unserem Server gelöscht. Wenn du nicht in die App kommst, schreib von der Adresse deines Kontos an ${mail}.</p>`,
      ],
    ],
  },
  privacy: {
    title: "Datenschutzerklärung",
    description:
      "Welche Daten Drinky verwendet, wo sie liegen und wie du sie löschst.",
    intro: [
      "In Drinky gibt es keine Werbung, keine Analyse-Dienste von Dritten und kein Tracking. Wir verkaufen keine Daten und verdienen kein Geld damit.",
      "Ohne Konto bleiben deine Getränke und dein Profil auf deinem Handy. Mit Konto liegt eine Kopie auf einem Server in der EU, damit du sie auf allen deinen Geräten hast. Du kannst sie jederzeit in der App löschen.",
    ],
    sections: [
      [
        "who",
        "Wer verantwortlich ist",
        `<p>Verantwortlich für Drinky und deine Daten ist ${provider} (${place}). Bei allen Fragen zum Datenschutz schreib an ${mail}.</p>`,
      ],
      [
        "data",
        "Welche Daten wir verwenden und wofür",
        `<h3>Dein Profil</h3>
<p>Name, Geschlecht, Gewicht, wie oft du Sport machst, deine Maßeinheiten und das Tagesziel, das sich daraus ergibt. Damit berechnen wir dein Ziel und die Zeit, bis du nüchtern bist.</p>
<h3>Deine Getränke</h3>
<p>Was du getrunken hast, wie viel und wann. Das zeigt dir Drinky im Verlauf und in den Statistiken.</p>
<h3>Dein Konto, falls du eines anlegst</h3>
<p>Deine E-Mail-Adresse und ein Passwort oder deine Anmeldung mit Apple. Das Passwort wird nur in einer geschützten Form gespeichert, die niemand lesen kann, auch wir nicht. Von Apple bekommen wir deinen Namen und deine E-Mail-Adresse. Die echte Adresse kannst du dabei verbergen.</p>
<p>Wir speichern auch, wann dein Konto zum ersten Mal synchronisiert wurde und an welchem Tag du die App zuletzt geöffnet hast. Daraus und aus den eingetragenen Getränken zählen wir für alle Konten zusammen, wie viele Leute Drinky verwenden und was sie eintragen. Wir schauen uns nur die Summen an, nie einzelne Personen.</p>
<h3>Technische Daten</h3>
<p>Wenn die App oder diese Website eine Verbindung ins Internet aufbaut, werden deine IP-Adresse und einige Angaben zu deinem Gerät mitgeschickt, zum Beispiel die Version des Systems. Das ist für die Verbindung nötig und hilft, Angriffe abzuwehren. Wir legen daraus kein Profil an.</p>
<h3>E-Mails an uns</h3>
<p>Wenn du uns schreibst, verwenden wir deine Adresse und deine Nachricht, um dir zu antworten. Cloudflare leitet deine E-Mail an unser Postfach bei Google (Gmail) weiter.</p>
<p>Du entscheidest, was du einträgst. Ohne Gewicht zum Beispiel kann Drinky eben kein Ziel für dich berechnen.</p>`,
      ],
      [
        "health",
        "Apple Health",
        `<p>Wenn du es erlaubst, speichert Drinky das Wasser, das du einträgst, in Apple Health. Gelesen werden dort nur Wasser-Einträge, und zwar um den Eintrag zu finden und zu entfernen, den du in Drinky löschst. Daten aus Apple Health verlassen dein Handy durch uns nie, und wir verwenden sie nie für Werbung. Du kannst die Erlaubnis jederzeit in den Einstellungen deines iPhones zurücknehmen.</p>`,
      ],
      [
        "legal-basis",
        "Warum wir das dürfen",
        `<p>Deine Kontodaten verwenden wir, um dir das zu bieten, wofür du dich angemeldet hast (Art. 6 Abs. 1 lit. b DSGVO). Dein Gewicht, dein Geschlecht und deine Getränke, vor allem die alkoholischen, können etwas über deine Gesundheit verraten. Auf unserem Server speichern wir sie nur mit deiner ausdrücklichen Einwilligung, die du in der App beim Anmelden oder Registrieren gibst (Art. 9 Abs. 2 lit. a DSGVO). Du kannst sie jederzeit widerrufen, indem du dein Konto löschst. Was davor passiert ist, bleibt rechtmäßig. Technische Daten verwenden wir, weil wir ein berechtigtes Interesse an einem sicheren und funktionierenden Dienst haben (Art. 6 Abs. 1 lit. f DSGVO). Dasselbe gilt, wenn wir deine E-Mails beantworten.</p>`,
      ],
      [
        "where",
        "Wo deine Daten liegen und wer uns hilft",
        `<p>Wir geben Daten nur an die Unternehmen weiter, ohne die Drinky nicht läuft. Sie dürfen sie nur dafür verwenden und müssen sie genauso gut schützen wie wir:</p>
<ul>
<li><b>Cloudflare</b> betreibt unseren Server und diese Website. Deine Getränke und dein Profil liegen in einer Datenbank in der EU, unter einer zufälligen Kennung und ohne deinen Namen oder deine E-Mail-Adresse.</li>
<li><b>Google</b> betreibt die Anmeldung (Firebase Authentication). Dort liegen deine E-Mail-Adresse, dein Name und dein geschütztes Passwort. Bis Version 1.7 hat Drinky auch die Getränke und das Profil bei Google gespeichert, in einer Datenbank in der EU (Cloud Firestore). Diese Kopie bleibt dort, bis du dein Konto löschst. Außerdem fragt die App ab und zu bei einem Google-Server nach, ob es eine Internetverbindung gibt. Dabei werden keine Angaben über dich geschickt, Google sieht aber deine IP-Adresse.</li>
<li><b>Apple</b> betreibt den App Store, die Anmeldung mit Apple und Apple Health und ist dafür selbst verantwortlich.</li>
</ul>
<p>Google und Cloudflare können Daten auch in den USA verarbeiten, zum Beispiel bei der Anmeldung. Beide nehmen am EU-U.S. Data Privacy Framework teil, das laut EU-Kommission ausreichend Schutz bietet.</p>
<p>Sonst geben wir Daten nur heraus, wenn uns ein Gesetz dazu zwingt.</p>`,
      ],
      [
        "how-long",
        "Wie lange wir sie behalten",
        `<ul>
<li><b>Auf deinem Handy:</b> bis du die App löschst. Was in Apple Health steht, bleibt dort, bis du es dort löschst.</li>
<li><b>Auf unserem Server:</b> bis du dein Konto löschst. Wenn du ein einzelnes Getränk entfernst, bleibt ein leerer Eintrag zurück, damit es nicht von einem anderen Gerät wiederkommt.</li>
<li><b>Nachdem du dein Konto gelöscht hast:</b> Deine Daten verschwinden sofort von unserem Server und innerhalb von 7 Tagen aus den Sicherungen. Die zufällige Kennung und den Zeitpunkt der Löschung behalten wir noch eine Weile, damit kein anderes Handy die Daten wieder hochlädt. Google entfernt die Anmeldedaten innerhalb von 180 Tagen aus seinen Sicherungen.</li>
<li><b>E-Mails:</b> bis deine Frage geklärt ist und wir sie nicht mehr brauchen.</li>
</ul>`,
      ],
      [
        "delete",
        "Deine Daten löschen",
        `<p>Öffne in der App das Menü, dann <b>Konto</b> und <b>Konto löschen</b>. Aktualisiere die App bitte vorher: Versionen bis 1.7 kennen unseren neuen Server nicht und können die Kopie dort nicht löschen. Wenn du nicht in die App kommst, schreib von der Adresse deines Kontos an ${mail}, dann erledigen wir das für dich.</p>`,
      ],
      [
        "rights",
        "Deine Rechte",
        `<p>Du kannst uns fragen, welche Daten wir von dir haben, eine Kopie davon bekommen und sie berichtigen, löschen oder einschränken lassen. Du kannst der Verwendung widersprechen und deine Einwilligung widerrufen. Eine E-Mail an ${mail} genügt.</p>
<p>Wenn du findest, dass wir etwas falsch machen, kannst du dich auch bei einer Datenschutzbehörde beschweren, zum Beispiel bei der an deinem Wohnort. Für uns zuständig ist die <a href="https://www.dsb.gv.at/">österreichische Datenschutzbehörde</a>.</p>`,
      ],
      [
        "age",
        "Kinder und Jugendliche",
        `<p>Ein Konto ist für Personen ab 16 Jahren gedacht. Bist du jünger, muss ein Elternteil zustimmen. Wenn dein Kind ohne deine Erlaubnis ein Konto hat, schreib uns, dann löschen wir es.</p>`,
      ],
      [
        "website",
        "Diese Website",
        `<p>drinky.party setzt keine Cookies, zählt keine Besucher und lädt nichts von den Websites anderer Unternehmen. Die Links zum App Store führen zu Apple.</p>`,
      ],
      [
        "changes",
        "Änderungen",
        `<p>Wenn sich bei Drinky etwas ändert, passen wir diese Seite und das Datum oben an. Wenn du ein Konto hast, informieren wir dich über wichtige Änderungen per E-Mail.</p>`,
      ],
    ],
  },
  terms: {
    title: "Nutzungsbedingungen",
    description: "Die Regeln für Drinky, kurz und verständlich.",
    intro: [
      `Drinky kommt von ${provider} („wir“). Diese Bedingungen gelten zwischen dir und uns, und zwar für die App, dein Konto und diese Website. Wenn du Drinky verwendest, stimmst du ihnen zu.`,
    ],
    sections: [
      [
        "estimates",
        "Drinky schätzt, es misst nicht",
        `<p><b>Kein Alkohol am Steuer!</b> Die Zeit bis nüchtern ist ein Durchschnitt, berechnet aus dem, was du einträgst. Sie kann um Stunden danebenliegen. Entscheide nicht danach, ob du fahren, arbeiten, Maschinen bedienen oder Medikamente nehmen kannst.</p>
<p>Auch das Tagesziel ist nur eine Faustregel und kein medizinischer Rat. Wenn du schwanger oder krank bist, Medikamente nimmst oder dir ärztlich gesagt wurde, wie viel du trinken sollst, halte dich daran und nicht an Drinky.</p>`,
      ],
      [
        "alcohol",
        "Alkohol",
        `<p>Drinky hilft dir, im Blick zu behalten, was du trinkst. Es soll dich nicht dazu bringen, Alkohol zu trinken. Die alkoholischen Getränke sind für Menschen gedacht, die dort, wo sie leben, alt genug dafür sind.</p>`,
      ],
      [
        "price",
        "Was es kostet",
        `<p>Nichts. Es gibt keine Werbung, kein Abo und in der App nichts zu kaufen. Für die Internetverbindung kann dein Anbieter etwas verrechnen.</p>`,
      ],
      [
        "account",
        "Dein Konto",
        `<p>Du kannst Drinky ohne Konto verwenden. Wenn du eines anlegst, musst du mindestens 16 sein oder die Erlaubnis eines Elternteils haben und eine E-Mail-Adresse verwenden, die dir gehört. Behalte dein Passwort für dich. Du kannst dein Konto jederzeit in der App löschen.</p>`,
      ],
      [
        "data",
        "Deine Daten",
        `<p>Was du einträgst, gehört dir. Was damit passiert, steht in der <a href="{privacy}">Datenschutzerklärung</a>.</p>`,
      ],
      [
        "rules",
        "Was nicht erlaubt ist",
        `<p>Verschaff dir keinen Zugang zu fremden Konten, greif unseren Server nicht an und überlaste ihn nicht, und kopiere oder verkaufe Drinky nicht. Die App, ihr Name und das lächelnde Glas gehören ${provider}. Wer ernsthaft gegen diese Regeln verstößt, dessen Konto können wir sperren.</p>`,
      ],
      [
        "availability",
        "Wenn etwas nicht geht",
        `<p>Drinky ist ein kleines, kostenloses Projekt. Wir geben uns Mühe, können aber nicht versprechen, dass es immer fehlerfrei läuft oder jede Funktion bleibt. Sollten wir es einmal einstellen, kündigen wir das rechtzeitig hier an.</p>`,
      ],
      [
        "liability",
        "Haftung",
        `<p>Wir haften unbeschränkt für Schäden, die wir vorsätzlich oder grob fahrlässig verursachen, für Schäden an Leben, Körper oder Gesundheit und überall dort, wo das Gesetz keine Beschränkung zulässt. Bei leichter Fahrlässigkeit haften wir nur, wenn wir eine wesentliche Pflicht verletzen, und nur für den typischen, vorhersehbaren Schaden. Deine Rechte als Verbraucherin oder Verbraucher bleiben bestehen.</p>`,
      ],
      [
        "apple",
        "Apple",
        `<p>Du bekommst Drinky aus dem App Store. Für die App selbst gilt deshalb auch der <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Standard-Lizenzvertrag von Apple</a>. Apple ist für Drinky nicht verantwortlich und hilft dabei auch nicht weiter. Wenn du Hilfe brauchst, <a href="{support}">schreib uns</a>.</p>`,
      ],
      [
        "changes",
        "Änderungen dieser Bedingungen",
        `<p>Wichtige Änderungen kündigen wir hier an, bevor sie gelten, und per E-Mail, wenn du ein Konto hast. Wenn du nicht einverstanden bist, kannst du dein Konto löschen und Drinky nicht mehr verwenden.</p>`,
      ],
      [
        "law",
        "Welches Recht gilt",
        `<p>Es gilt österreichisches Recht. Als Verbraucherin oder Verbraucher hast du zusätzlich den Schutz der Gesetze des Landes, in dem du lebst, und kannst dort vor Gericht gehen. Wenn eine dieser Bedingungen ungültig ist, gelten die anderen trotzdem.</p>`,
      ],
      ["contact", "Kontakt", `<p>${provider}, ${place}<br>${mail}</p>`],
    ],
  },
  notFound: "Dieses Glas ist leer.",
};
