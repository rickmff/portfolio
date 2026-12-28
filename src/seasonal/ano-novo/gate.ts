import { HOLIDAY, INTRO_ATTR, INTRO_SEEN_KEY, OPT_OUT_KEY, WINDOW, WINDOW_OK } from "./config";

/**
 * Inline <head> script, run once before paint. Sets <html data-holiday> when the visitor's local
 * date is in the window (or `?holiday=force` / `?holiday=ano-novo`), unless they opted out. It
 * runs after the other holidays' gates, so with `force` this one wins. On the first page of a
 * browser session it also sets <html data-ny-intro>, which covers the page with the opening
 * firework (Intro.tsx) before anything paints; not under prefers-reduced-motion. Fails closed.
 */
export const GATE_SCRIPT = WINDOW_OK
  ? `(function(){try{var h=${JSON.stringify(HOLIDAY)},s=${JSON.stringify(WINDOW.start)},e=${JSON.stringify(WINDOW.end)};` +
    `var q=new URLSearchParams(location.search).get("holiday");` +
    `if(q&&q!=="force"&&q!==h)return;` +
    `if(!q){` +
    `try{if(localStorage.getItem(${JSON.stringify(OPT_OUT_KEY)})===h)return}catch(_){}` +
    `var n=new Date(),m=("0"+(n.getMonth()+1)).slice(-2)+"-"+("0"+n.getDate()).slice(-2);` +
    `if(s<=e?(m<s||m>e):(m<s&&m>e))return}` +
    `var d=document.documentElement;d.setAttribute("data-holiday",h);` +
    `if(/^\\/(admin|api)(\\/|$)/.test(location.pathname)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;` +
    `try{if(sessionStorage.getItem(${JSON.stringify(INTRO_SEEN_KEY)}))return}catch(_){}` +
    `d.setAttribute(${JSON.stringify(INTRO_ATTR)},"")}catch(_){}})()`
  : "";
