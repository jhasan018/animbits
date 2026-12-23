"use client";

import { Morph, useTransitionRouter } from "animbits/page-transition";
import { projects } from "@/lib/work";

export default function PTDetail({ slug }: { slug: string }) {
  const p = projects.find((x) => x.slug === slug)!;
  const router = useTransitionRouter();
  return (
    <div style={{ padding: "28px 5vw 60px", maxWidth: 1000, margin: "0 auto" }}>
      <button className="pv-btn" style={{ background: "#262626", color: "#fff", marginBottom: 20 }} onClick={() => router.back()}>← Back</button>
      <Morph as="img" name={`pv-img-${p.slug}`} src={p.image} alt="" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 8, display: "block" }} />
      <Morph as="h1" name={`pv-title-${p.slug}`} lang={p.lang} className="pv-title" style={{ marginTop: 20, width: "fit-content" }}>
        {p.title}
      </Morph>
      <p className="pv-sub" style={{ maxWidth: "50ch", marginTop: 12 }}>{p.summary}</p>
    </div>
  );
}
