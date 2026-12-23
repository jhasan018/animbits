/**
 * A tiny inline script for <head> that sets the theme before the page paints, so there's no flash
 * of the wrong theme. It reads the saved choice (or the system setting) and sets the attribute on <html>.
 *
 *   <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
 */
export function themeInitScript({ attribute = "data-theme", storageKey = "animbits-theme" }: { attribute?: string; storageKey?: string } = {}): string {
  const a = JSON.stringify(attribute);
  const k = JSON.stringify(storageKey);
  return `(function(){try{var t=localStorage.getItem(${k});if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var d=document.documentElement;d.setAttribute(${a},t);d.style.colorScheme=t}catch(e){}})();`;
}
