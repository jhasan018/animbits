import Hero from "@/components/library/Hero";
import Browser from "@/components/library/Browser";

export default function Library() {
  return (
    <main>
      <Hero />
      <Browser />
      <footer className="lib-foot">
        <span>MIT license · made by <a href="https://devjahid.vercel.app/">Jahid Hasan</a></span>
        <a href="https://www.npmjs.com/package/animbits">animbits on npm</a>
      </footer>
    </main>
  );
}
