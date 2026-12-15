export type Lang = 'it' | 'en'
export type Page = '' | 'servizi' | 'lavori' | 'contatti'

// Every page exists in both languages; Italian keeps the original addresses.
export const PATHS: Record<Lang, Record<Page, string>> = {
  it: { '': '/', servizi: '/servizi/', lavori: '/lavori/', contatti: '/contatti/' },
  en: { '': '/en/', servizi: '/en/services/', lavori: '/en/work/', contatti: '/en/contact/' },
}

export const other = (lang: Lang): Lang => (lang === 'it' ? 'en' : 'it')

// each entry index.html sets <html lang>
export const docLang = (): Lang => (document.documentElement.lang === 'en' ? 'en' : 'it')

const KEY = 'lang'

// The switch remembers the choice, which then wins over the device language.
export function remember(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    // storage off: the same-origin referrer still keeps the redirect from undoing the switch
  }
}

// A saved choice first, otherwise Italian only for an Italian device.
export function wanted(saved: string | null, languages: readonly string[]): Lang {
  if (saved === 'it' || saved === 'en') return saved
  return /^it\b/i.test(languages[0] ?? '') ? 'it' : 'en'
}

// Inline in <head>, before paint: a visitor arriving from outside lands on their language.
// Crawlers are never redirected, so both versions stay indexable through hreflang.
export const pickScript = (here: Lang, there: string) =>
  `(function(){try{var r=document.referrer;` +
  `if(r&&new URL(r).origin===location.origin||navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless|preview|inspection/i.test(navigator.userAgent))return;` +
  `var s=null;try{s=localStorage.getItem('${KEY}')}catch(e){}` +
  `if((${wanted})(s,navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language])!=='${here}')location.replace('${there}'+location.search+location.hash)` +
  `}catch(e){}})()`
