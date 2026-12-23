import { LogoWall, type Logo } from "animbits/logo-wall";

// Wordmarks for the (made-up) clients, drawn as inline SVG so they stay sharp and need no files.
const W = ({ children, w = 220 }: { children: React.ReactNode; w?: number }) => (
  <svg viewBox={`0 0 ${w} 60`} width="100%" height="100%" style={{ maxHeight: 54 }} aria-hidden="true">
    {children}
  </svg>
);
const T = (p: React.SVGProps<SVGTextElement>) => <text x="50%" y="58%" textAnchor="middle" dominantBaseline="middle" fill="currentColor" {...p} />;

const logos: Logo[] = [
  { name: "Nodi Coffee", node: <W><circle cx="40" cy="30" r="12" fill="#f2b705" /><T x="60%" fontSize="34" fontWeight="800" style={{ fontStretch: "78%" }}>nodi</T></W> },
  { name: "Riverline Architects", node: <W><path d="M20 38 C50 18 80 48 110 28 S170 18 200 34" stroke="currentColor" strokeWidth="3" fill="none" /><T y="22%" fontSize="15" fontWeight="600" letterSpacing="5">RIVERLINE</T></W> },
  { name: "Bengal Textile Museum", node: <W><path d="M110 8 L128 30 L110 52 L92 30 Z" fill="none" stroke="currentColor" strokeWidth="2.5" /><T x="50%" y="88%" fontSize="11" fontWeight="600" letterSpacing="2">BENGAL TEXTILE MUSEUM</T></W> },
  { name: "Shapla Health", node: <W><path d="M48 14c5 7 5 15 0 22-5-7-5-15 0-22z" fill="#e7a2b5" /><T x="58%" fontSize="28" fontWeight="700">Shapla</T></W> },
  { name: "Dhaka Transit Authority", node: <W><rect x="18" y="14" width="40" height="32" rx="6" fill="currentColor" /><T x="38" fontSize="18" fontWeight="900" fill="#000" style={{ fontStretch: "62%" }}>N3</T><T x="64%" fontSize="20" fontWeight="800" style={{ fontStretch: "70%" }}>DHAKA TRANSIT</T></W> },
  { name: "Sobuj Pata", node: <W><T fontSize="30" fontWeight="800" lang="bn" style={{ fontFamily: "var(--bn)" }}>সবুজ পাতা</T></W> },
  { name: "Meghna Tea", node: <W><T fontSize="30" fontStyle="italic" fontWeight="300">Meghna Tea</T></W> },
  { name: "Kantha & Co", node: <W><T fontSize="24" fontWeight="500" letterSpacing="3">KANTHA&amp;CO</T><path d="M40 48 h140" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" /></W> },
  { name: "Lalbagh Press", node: <W><T fontSize="26" fontWeight="900" style={{ fontStretch: "125%" }}>LALBAGH</T></W> },
  { name: "Ilish Foods", node: <W><path d="M22 30 C40 14 70 14 86 30 C70 46 40 46 22 30 Z M86 30 l12 -10 v20 z" fill="currentColor" /><T x="64%" fontSize="26" fontWeight="700">ilish</T></W> },
  { name: "Rickshaw Labs", node: <W><circle cx="34" cy="30" r="14" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="34" cy="30" r="3" fill="currentColor" /><T x="62%" fontSize="22" fontWeight="600" style={{ fontStretch: "85%" }}>Rickshaw Labs</T></W> },
  { name: "Sundarban Outdoor", node: <W><path d="M20 46 L36 18 L52 46 Z M40 46 L56 24 L72 46 Z" fill="currentColor" /><T x="62%" fontSize="19" fontWeight="800" letterSpacing="1">SUNDARBAN</T></W> },
];

export default function ClientLogos() {
  return <LogoWall logos={logos} slots={8} columns={4} interval={2000} cellHeight="clamp(84px, 10vw, 128px)" label="Clients" className="logos" />;
}
