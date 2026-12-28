import { email, provider } from "../src/site.mjs";

const mail = `<a href="mailto:${email}">${email}</a>`;
const place = "Vienna, Austria";

export default {
  lang: "en",
  name: "English",
  nav: { language: "Language", home: "Home" },
  place,
  footer: { privacy: "Privacy", terms: "Terms", support: "Support" },
  updated: "Last updated:",
  time: "{h}h {m}m",
  drinks: {
    water: "Water",
    juice: "Juice",
    dairy: "Dairy",
    tea: "Tea",
    soda: "Soda",
    coffee: "Coffee",
    energyDrink: "Energy drink",
    beer: "Beer",
    cocktail: "Cocktail",
    wine: "Wine",
    spirit: "Spirit",
  },
  home: {
    title: "Drinky: water and drink tracker for iPhone and iPad",
    description:
      "Drinky counts what you drink, from water to wine, shows how close you are to your daily goal and estimates when you'll be sober again. Free, no ads.",
    heading: "Track your drinking habits!",
    lead: "Water fills the glass. Coffee helps a little. Beer takes some of it back. Drinky keeps count and estimates when you'll be sober again.",
    badge: "Download Drinky on the App Store",
    glass: "Smiling glass of water",
    goal: "of the daily goal",
    sober: "until sober",
    try: "Go on, have a drink:",
    reset: "Start over",
    note: "Calculated like in the app, for someone who weighs 75\u00a0kg.",
    screen: "Home screen of Drinky with a glass that fills up during the day",
    worthHeading: "Not every sip counts the same",
    fills: "Fills your glass",
    fillsText: "This much of the drink counts towards your daily goal.",
    drains: "Drains your glass",
    drainsText:
      "Alcohol makes your body lose water. This much gets taken off again.",
    factsHeading: "Good to know",
    facts: [
      ["Free", "No ads, no subscription, no tracking."],
      [
        "No account needed",
        "Without one, your drinks stay on your phone. Sign in if you want them on your other devices too.",
      ],
      ["Apple Health", "If you allow it, your water shows up there as well."],
      [
        "A goal that fits you",
        "Worked out from your weight and how much you exercise.",
      ],
      ["iPhone and iPad", "In English, German and Hungarian."],
    ],
    warning:
      "The sober time is a rough estimate. Never use it to decide whether you can drive.",
  },
  support: {
    title: "Support",
    description: "Help with Drinky: questions, answers and how to reach us.",
    intro: `Something isn't working, or you have an idea? Write to ${mail}. We usually answer within two days.`,
    items: [
      [
        "I forgot my password",
        "<p>In the app, open the menu at the top right, then <b>Account</b> and <b>Forgot Password</b>. We'll send you a link for a new one. If nothing arrives, have a look in your spam folder.</p>",
      ],
      [
        "Do I need an account?",
        "<p>No. Without an account everything stays on your phone. With one, your drinks and settings are also there on your other devices or on a new phone.</p>",
      ],
      [
        "How do I remove a drink?",
        "<p>Open <b>History</b> and tap the red bin next to the drink.</p>",
      ],
      [
        "How does the sober timer work?",
        "<p>Drinky takes the amount and strength of your drinks, your weight and your gender, and works out an average with the Widmark formula. Your body may need longer. The timer doesn't tell you that your blood alcohol is zero, so never use it to decide whether you can drive.</p>",
      ],
      [
        "Why does beer lower my percentage?",
        "<p>Alcohol makes your body lose more water. Drinky takes off roughly what you'd have to drink to make up for it.</p>",
      ],
      [
        "What does Drinky do with Apple Health?",
        "<p>If you allow it, Drinky saves the water you log there, and removes it again when you delete it in Drinky. Other drinks are not saved. You can withdraw the permission at any time in the settings of your iPhone.</p>",
      ],
      [
        "How do I delete my account?",
        `<p>Open the menu, then <b>Account</b> and <b>Delete account</b>. This also deletes your data on our server. If you can't get into the app, write to ${mail} from the address of your account.</p>`,
      ],
    ],
  },
  privacy: {
    title: "Privacy policy",
    description: "Which data Drinky uses, where it is stored and how you delete it.",
    intro: [
      "Drinky has no ads, no third-party analytics and no tracking. We don't sell data and we don't make money with it.",
      "Without an account, your drinks and your profile stay on your phone. With an account, a copy is kept on a server in the EU, so that you find it on all your devices. You can delete it in the app at any time.",
    ],
    sections: [
      [
        "who",
        "Who is responsible",
        `<p>Drinky is made by ${provider} (${place}), who is responsible for your data. For anything about privacy, write to ${mail}.</p>`,
      ],
      [
        "data",
        "What data we use, and why",
        `<h3>Your profile</h3>
<p>Name, gender, weight, how often you exercise, your units and the daily goal that follows from them. We need this to work out your goal and your sober time.</p>
<h3>Your drinks</h3>
<p>What you drank, how much and when. This is what Drinky shows you in your history and your statistics.</p>
<h3>Your account, if you create one</h3>
<p>Your email address and a password, or your Apple sign-in. The password is only stored in a protected form that nobody can read, us included. From Apple we get your name and your email address, and you can choose to hide the real address.</p>
<p>We also store when your account first synced and the last day you opened the app. From this and the logged drinks we count, for all accounts together, how many people use Drinky and what they log. We only look at totals, never at single people.</p>
<h3>Technical data</h3>
<p>When the app or this website connects to the internet, your IP address and some details about your device are sent along, for example the version of the system. This is needed for the connection and helps to stop attacks. We don't build a profile from it.</p>
<h3>Emails to us</h3>
<p>If you write to us, we use your address and your message to answer you. Cloudflare forwards your email to our mailbox at Google (Gmail).</p>
<p>You decide what you enter. Without a weight, for example, Drinky just can't work out a goal for you.</p>`,
      ],
      [
        "health",
        "Apple Health",
        `<p>If you allow it, Drinky saves the water you log in Apple Health. It only reads water entries there to find and remove the one you delete in Drinky. Data from Apple Health never leaves your phone through us, and we never use it for advertising. You can withdraw the permission at any time in the settings of your iPhone.</p>`,
      ],
      [
        "legal-basis",
        "What allows us to do this",
        `<p>We use your account data to provide what you signed up for (Article 6(1)(b) GDPR). Your weight, your gender and your drinks, above all the alcoholic ones, can say something about your health. We only keep them on our server with your explicit consent, which you give in the app when you sign in or register (Article 9(2)(a) GDPR). You can withdraw it at any time by deleting your account; what happened before stays lawful. Technical data is used because we have a legitimate interest in a service that is safe and works (Article 6(1)(f) GDPR). The same goes for answering your emails.</p>`,
      ],
      [
        "where",
        "Where your data is, and who helps us",
        `<p>We pass data on only to the companies we need to run Drinky. They may use it only for that and have to protect it just as well as we do:</p>
<ul>
<li><b>Cloudflare</b> runs our server and this website. Your drinks and your profile are in a database in the EU, under a random ID and without your name or email address.</li>
<li><b>Google</b> runs the sign-in (Firebase Authentication). Your email address, your name and your protected password are there. Up to version 1.7, Drinky also kept the drinks and the profile with Google, in a database in the EU (Cloud Firestore). That copy stays there until you delete your account. The app also asks a Google server now and then whether there is an internet connection. No data about you is part of that request, but Google sees your IP address.</li>
<li><b>Apple</b> runs the App Store, the Apple sign-in and Apple Health, and is itself responsible for them.</li>
</ul>
<p>Google and Cloudflare can also process data in the USA, for example at sign-in. Both take part in the EU-U.S. Data Privacy Framework, which the EU Commission considers sufficient protection.</p>
<p>Beyond that, we only hand over data if a law forces us to.</p>`,
      ],
      [
        "how-long",
        "How long we keep it",
        `<ul>
<li><b>On your phone:</b> until you delete the app. What is in Apple Health stays there until you delete it there.</li>
<li><b>On our server:</b> until you delete your account. If you remove a single drink, an empty entry stays behind so that it doesn't come back from another device.</li>
<li><b>After you delete your account:</b> your data is removed from our server right away and disappears from its backups within 7 days. For a while we keep the random ID and the time of the deletion, so that another phone can't upload the data again. Google removes the sign-in data from its backups within 180 days.</li>
<li><b>Emails:</b> until your question is settled and we no longer need them.</li>
</ul>`,
      ],
      [
        "delete",
        "Deleting your data",
        `<p>Open the menu in the app, then <b>Account</b> and <b>Delete account</b>. Please update to the latest version first: versions up to 1.7 don't know our new server and can't delete the copy there. If you can't get into the app, write to ${mail} from the address of your account and we'll do it for you.</p>`,
      ],
      [
        "rights",
        "Your rights",
        `<p>You can ask us which data we have about you, get a copy of it, and have it corrected, deleted or restricted. You can object to its use and withdraw your consent. An email to ${mail} is enough.</p>
<p>If you think we're doing something wrong, you can also complain to a data protection authority, for example the one where you live. For us, it is the <a href="https://www.dsb.gv.at/">Austrian data protection authority</a>.</p>`,
      ],
      [
        "age",
        "Children and young people",
        `<p>Accounts are for people aged 16 and over. If you're younger, a parent has to agree. If you find out that your child has an account without your permission, write to us and we'll delete it.</p>`,
      ],
      [
        "website",
        "This website",
        `<p>drinky.party sets no cookies, counts no visitors and loads nothing from other companies' websites. The links to the App Store lead to Apple.</p>`,
      ],
      [
        "changes",
        "Changes",
        `<p>If something changes in Drinky, we update this page and the date at the top. If you have an account, we'll tell you about important changes by email.</p>`,
      ],
    ],
  },
  terms: {
    title: "Terms of use",
    description: "The rules for using Drinky, short and in plain words.",
    intro: [
      `These terms apply between you and ${provider}, who makes Drinky ("we"). They cover the app, your account and this website. By using Drinky, you accept them.`,
    ],
    sections: [
      [
        "estimates",
        "Drinky estimates, it doesn't measure",
        `<p><b>Never drink and drive.</b> The sober time is an average worked out from what you enter. It can be wrong by hours. Don't use it to decide whether you can drive, work, operate machines or take medicine.</p>
<p>The daily goal is a rule of thumb too, not medical advice. If you are pregnant, are ill, take medicine or were told by a doctor how much to drink, follow your doctor and not Drinky.</p>`,
      ],
      [
        "alcohol",
        "Alcohol",
        `<p>Drinky helps you keep an eye on what you drink. It isn't meant to encourage you to drink alcohol. The alcoholic drinks are for people who are old enough to drink where they live.</p>`,
      ],
      [
        "price",
        "What it costs",
        `<p>Nothing. There are no ads, no subscriptions and nothing to buy in the app. Your provider may charge you for the internet connection.</p>`,
      ],
      [
        "account",
        "Your account",
        `<p>You can use Drinky without an account. If you create one, you have to be 16 or older or have the permission of a parent, and use an email address that belongs to you. Keep your password to yourself. You can delete your account in the app at any time.</p>`,
      ],
      [
        "data",
        "Your data",
        `<p>What you enter belongs to you. What happens to it is explained in the <a href="{privacy}">privacy policy</a>.</p>`,
      ],
      [
        "rules",
        "What isn't allowed",
        `<p>Don't break into other people's accounts, don't attack or overload our server, and don't copy or sell Drinky. The app, its name and the smiling glass belong to ${provider}. If someone seriously breaks these rules, we can block their account.</p>`,
      ],
      [
        "availability",
        "If something doesn't work",
        `<p>Drinky is a small, free project. We do our best, but we can't promise that it always runs without errors or that every feature stays. If we ever shut it down, we'll announce it here in good time.</p>`,
      ],
      [
        "liability",
        "Liability",
        `<p>We are fully liable for damage we cause on purpose or through gross negligence, for harm to life, body or health, and wherever the law doesn't allow a limit. For slight negligence we are only liable if we break an essential duty, and only for damage that is typical and foreseeable. Your rights as a consumer remain in place.</p>`,
      ],
      [
        "apple",
        "Apple",
        `<p>You get Drinky from the App Store. For the app itself, Apple's <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">standard licence agreement</a> applies as well. Apple isn't responsible for Drinky and doesn't provide support for it. For help, <a href="{support}">contact us</a>.</p>`,
      ],
      [
        "changes",
        "Changes to these terms",
        `<p>We announce important changes here before they apply, and by email if you have an account. If you don't agree, you can delete your account and stop using Drinky.</p>`,
      ],
      [
        "law",
        "Which law applies",
        `<p>Austrian law applies. If you're a consumer, you also keep the protection of the law of the country you live in, and you can go to court there. If one of these terms isn't valid, the others still are.</p>`,
      ],
      [
        "contact",
        "Contact",
        `<p>${provider}, ${place}<br>${mail}</p>`,
      ],
    ],
  },
  notFound: "This glass is empty.",
};

