import { notFound } from "next/navigation";
import Preview from "@/components/previews/Previews";
import { docs } from "@/lib/docs";

export function generateStaticParams() {
  return docs.map((d) => ({ slug: d.id }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!docs.some((d) => d.id === slug)) notFound();
  return <Preview slug={slug} />;
}
