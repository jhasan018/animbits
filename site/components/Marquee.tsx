import { ScrollVelocityText } from "animbits/scroll-velocity-text";
import Tag from "./Tag";

const Star = () => <span className="mq-star" aria-hidden="true">✳</span>;

export default function Marquee() {
  return (
    <section className="marquee zone" aria-label="What we do">
      <Tag names={["ScrollVelocityText"]} />
      <ScrollVelocityText separator={<Star />} speed={70} gap="0.4em">
        <span className="mq">Brand identity · Websites · Motion · Packaging · Type</span>
      </ScrollVelocityText>
      <ScrollVelocityText separator={<Star />} speed={55} direction={-1} gap="0.4em">
        <span className="mq mq-bn" lang="bn">ব্র্যান্ড · ওয়েবসাইট · মোশন · প্যাকেজিং · বাংলা টাইপ</span>
      </ScrollVelocityText>
    </section>
  );
}
