"use client";

import { AnimatedField } from "animbits/animated-field";
import { MorphButton } from "animbits/morph-button";
import Tag from "./Tag";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Contact() {
  return (
    <section id="contact" className="ink section zone" data-minimap-label="Contact">
      <Tag names={["AnimatedField", "MorphButton"]} />
      <div className="wrap contact">
        <div>
          <h2 className="display h2">Tell us about your project</h2>
          <p className="lede muted" style={{ marginTop: 24 }}>We reply within two working days, in English or Bangla.</p>
          <address className="small muted">
            <span>hello@oxbow.example</span>
            <span>Road 27, Dhanmondi, Dhaka</span>
          </address>
        </div>
        <form
          action={async () => {
            // Demo only: nothing is sent.
            await wait(1400);
          }}
        >
          <div className="row">
            <AnimatedField name="name" label="Your name" required autoComplete="name" accent="#f2b705" showValid />
            <AnimatedField name="email" type="email" label="Email" required autoComplete="email" accent="#f2b705" showValid />
          </div>
          <AnimatedField name="city" label="শহর (ঐচ্ছিক)" hint="City, optional" accent="#f2b705" />
          <AnimatedField
            name="message"
            label="What are you making?"
            multiline
            rows={5}
            required
            accent="#f2b705"
            validate={(v) => (v.trim().length < 20 ? "A sentence or two helps us reply well." : null)}
          />
          <div>
            <MorphButton color="#f2b705" textColor="#000" loadingText="Sending" successText="Sent. Talk soon." resetAfter={2600}>
              Send message
            </MorphButton>
          </div>
          <p className="small muted" style={{ margin: 0 }}>This is a demo form. Nothing is sent anywhere.</p>
        </form>
      </div>
    </section>
  );
}
