import { docs as raw, groups, type Doc } from "./docs";

/** All components, in category order (the order of `groups`). */
export const docs = [...raw].sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group));

/** First sentence of the summary, for cards and search results. */
export const short = (d: Doc) => d.summary.split(/(?<=\.)\s/)[0];
export const counts = Object.fromEntries(groups.map((g) => [g, docs.filter((d) => d.group === g).length])) as Record<(typeof groups)[number], number>;
export const media = (id: string) => ({ video: `/media/${id}.mp4`, poster: `/media/${id}.webp` });
export { groups };
export type { Doc };
