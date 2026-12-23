import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CaseStudy from "@/components/CaseStudy";
import { projects } from "@/lib/work";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  return { title: p ? `${p.title} · Oxbow (animbits demo)` : "Oxbow" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = projects.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  return <CaseStudy p={projects[i]} next={projects[(i + 1) % projects.length]} />;
}
