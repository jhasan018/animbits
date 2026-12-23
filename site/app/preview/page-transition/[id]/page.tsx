import { notFound } from "next/navigation";
import PTDetail from "@/components/previews/PTDetail";
import { projects } from "@/lib/work";

export function generateStaticParams() {
  return projects.slice(0, 6).map((p) => ({ id: p.slug }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = projects.find((x) => x.slug === id);
  if (!p) notFound();
  return <PTDetail slug={p.slug} />;
}
