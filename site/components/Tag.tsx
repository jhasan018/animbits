import { docs } from "@/lib/docs";

const slugOf = (name: string) => (name === "Morph" ? "page-transition" : docs.find((d) => d.name === name)?.id ?? "");

/** Labels the animbits components used in a part of the page. Visible when "Show components" is on. */
export default function Tag({ names }: { names: string[] }) {
  return (
    <span className="tag">
      {names.map((n) => (
        <a key={n} href={`/c/${slugOf(n)}`}>
          {n}
        </a>
      ))}
    </span>
  );
}
