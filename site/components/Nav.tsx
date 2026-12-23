import { TransitionLink } from "animbits/page-transition";

export default function Nav() {
  return (
    <nav className="wrap nav" aria-label="Main">
      <TransitionLink href="/demo" className="logo">
        Oxbow
      </TransitionLink>
      <ul>
        <li><a href="/demo#work">Work</a></li>
        <li><a href="/demo#process">Process</a></li>
        <li><a href="/demo#studio">Studio</a></li>
        <li><a href="/demo#pricing">Pricing</a></li>
        <li><a href="/">Components</a></li>
      </ul>
      <a className="cta" href="/demo#contact" data-cursor="Say hi">
        Start a project
      </a>
    </nav>
  );
}
