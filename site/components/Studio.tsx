import { Milestone, ScrollTimeline } from "animbits/scroll-timeline";
import Tag from "./Tag";
import ClientLogos from "./ClientLogos";

export default function Studio() {
  return (
    <section id="studio" className="section zone" data-minimap-label="Studio">
      <Tag names={["ScrollTimeline"]} />
      <div className="wrap">
        <div className="section-head">
          <h2 className="display h2">Seven years in Dhaka</h2>
          <p className="lede muted">Still one room. A bigger one.</p>
        </div>
        <ScrollTimeline color="#000" trackColor="#e0e0e0" dotFill="#fff" bend={72} className="timeline">
          <Milestone label="2019" title="Two people, one room">A rented room in Dhanmondi, two laptops and one client: a café that needed a menu.</Milestone>
          <Milestone label="2020" title="Eleven shops online">During lockdown we moved eleven local shops online in four months, most of them selling over bKash.</Milestone>
          <Milestone label="2022" title="Our first museum">The Jamdani Archive put 612 saris online and taught us how to build for slow phones in far-away places.</Milestone>
          <Milestone label="২০২৩" title="বাংলা ম্যাগাজিন">সবুজ পাতার জন্য নতুন মাস্টহেড আর ওয়েবসাইট। একটা যুক্তাক্ষরও ভাঙেনি।</Milestone>
          <Milestone label="2026" title="Six people, 48 sites">Brands, museums, a transit authority and a lot of coffee. Booking projects for spring 2027.</Milestone>
        </ScrollTimeline>
        <div className="clients zone">
          <Tag names={["LogoWall"]} />
          <h3 className="h3" style={{ margin: "0 0 24px" }}>People we have worked with</h3>
          <ClientLogos />
        </div>
      </div>
    </section>
  );
}
