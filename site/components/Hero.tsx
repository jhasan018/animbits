import HeroParticles from "./HeroParticles";
import Nav from "./Nav";
import Tag from "./Tag";

export default function Hero() {
  return (
    <header id="top" className="ink hero zone" data-minimap-label="Intro">
      <Tag names={["Preloader", "ParticleMorph", "ContextCursor", "SectionMinimap"]} />
      <Nav />
      <div className="hero-stage">
        <HeroParticles />
      </div>
      <div className="wrap hero-foot">
        <h1>A design and engineering studio in Dhaka. We make websites that feel alive and still load on a 2G phone.</h1>
        <dl className="hero-facts">
          <div><dt>Since</dt><dd>2019</dd></div>
          <div><dt>People</dt><dd>6</dd></div>
          <div><dt>Sites live</dt><dd>48</dd></div>
        </dl>
      </div>
    </header>
  );
}
