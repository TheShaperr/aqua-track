// Opens the page in the language of the visitor. Whoever comes from another page
// of this website has chosen the language and stays on it.
if (!document.referrer.startsWith(location.origin + "/")) {
  const language = navigator.language.slice(0, 2);
  if (language === "de" || language === "hu") location.replace(`/${language}/`);
}
