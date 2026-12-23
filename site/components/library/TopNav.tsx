"use client";

import { TransitionLink } from "animbits/page-transition";

export default function TopNav() {
  return (
    <header className="lib-top">
      <TransitionLink href="/" className="lib-logo" aria-label="animbits, all components">
        <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#f2b705" /><g fill="#000"><rect x="14" y="14" width="15" height="15" rx="3" /><rect x="35" y="14" width="15" height="15" rx="7.5" /><rect x="14" y="35" width="15" height="15" rx="7.5" /></g><rect x="35" y="35" width="15" height="15" rx="3" fill="#fff" /></svg>
        animbits
      </TransitionLink>
      <nav aria-label="Site" className="lib-links">
        <TransitionLink href="/">Components</TransitionLink>
        <a href="/demo">Demo site</a>
        <a href="https://www.npmjs.com/package/animbits">npm</a>
      </nav>
      <button className="lib-search-btn" onClick={() => window.dispatchEvent(new Event("animbits:palette"))} aria-label="Search components (Command K)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <span>Search</span>
        <kbd>⌘K</kbd>
      </button>
    </header>
  );
}
