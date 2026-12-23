export type Project = {
  slug: string;
  title: string;
  lang?: "bn";
  kind: string;
  year: number;
  client: string;
  services: string;
  image: string;
  summary: string;
  challenge: string;
  made: string;
  stats: {
    value: number;
    label: string;
    format?: Intl.NumberFormatOptions;
    locale?: string;
    suffix?: string;
    chart?: { variant: "spark" | "ring" | "bars"; data?: number[]; max?: number; description?: string };
  }[];
  before?: { src: string; alt: string; caption: string };
  gallery?: { src: string; alt: string; reveal: "lines" | "brush" | "dither"; wide?: boolean }[];
  shop?: boolean;
  signIn?: boolean;
  routes?: boolean;
  video?: { src: string; poster: string; alt: string; title: string };
};

export const projects: Project[] = [
  {
    slug: "nodi-coffee",
    title: "Nodi Coffee",
    kind: "Brand, packaging and shop",
    year: 2026,
    client: "Nodi Coffee Roasters",
    services: "Identity, packaging, e-commerce",
    image: "/work/nodi.webp",
    summary: "A roastery buying from hill-tract farms wanted to look as good as it tastes.",
    challenge:
      "Nodi sold excellent beans in plain brown bags. Cafés loved them; nobody else had heard of them. They needed a brand that could stand on a supermarket shelf and a shop that sells on a phone in Bandarban as well as in Gulshan.",
    made:
      "A wordmark drawn from a single circle, a turmeric glaze that runs from the mug to the bag to the website, and a shop that weighs 180 KB before images. Every bag names the farm and the roast date.",
    stats: [
      { value: 3.4, label: "times more online orders in six months", suffix: "×", chart: { variant: "spark", data: [12, 13, 12, 17, 21, 20, 27, 33, 41], description: "From 12 to 41 orders a week" } },
      { value: 182, label: "KB for the shop's first page, of a 500 KB budget", suffix: " KB", chart: { variant: "ring", max: 500 } },
      { value: 41, label: "cafés now stock the beans", chart: { variant: "bars", data: [3, 7, 12, 19, 27, 34, 41], description: "Up from 3 cafés a year ago" } },
    ],
    before: { src: "/work/nodi-before.webp", alt: "Before: a plain kraft bag labelled COFFEE and a white mug", caption: "Drag to compare. Left: the bag and cup Nodi used before. Right: the new brand." },
    gallery: [
      { src: "/process/wordmark.webp", alt: "The nodi wordmark on its construction grid", reveal: "lines" },
      { src: "/process/moodboard.webp", alt: "Moodboard with turmeric, clay and black swatches", reveal: "dither" },
      { src: "/process/website.webp", alt: "The Nodi online shop in a browser", reveal: "brush", wide: true },
    ],
    shop: true,
  },
  {
    slug: "padma-riverfront",
    title: "Padma Riverfront",
    kind: "Architecture site",
    year: 2025,
    client: "Riverline Architects",
    services: "Website, 3D storytelling",
    image: "/work/padma.webp",
    summary: "A public promenade with night markets, told through scroll and light.",
    challenge:
      "The architects had beautiful renders and a hard story to tell: why a city should spend on shade, benches and light instead of another road.",
    made:
      "A long scroll that walks the promenade from dusk to night, with the renders pinned beside short chapters on shade, water and safety. It became the deck they presented to the city.",
    stats: [
      { value: 1.2, label: "km of promenade, walked in one scroll", format: { maximumFractionDigits: 1 } },
      { value: 9, label: "minutes average time on page" },
      { value: 2, label: "city councils asked for the link" },
    ],
    video: { src: "/video/padma-walk.mp4", poster: "/video/padma-walk-poster.webp", alt: "Walking under the riverfront roof at dusk", title: "Walk the promenade" },
  },
  {
    slug: "jamdani-archive",
    title: "Jamdani Archive",
    kind: "Exhibition and catalogue",
    year: 2025,
    client: "Bengal Textile Museum",
    services: "Exhibition identity, online catalogue",
    image: "/work/jamdani.webp",
    summary: "Four hundred years of woven muslin, scanned thread by thread.",
    challenge:
      "The museum had 600 jamdani saris and a reading room that seats twelve. They wanted the collection to be seen by weavers, students and the diaspora, not only by visitors to Dhaka.",
    made:
      "An exhibition identity built from the diamond motifs in the cloth, and an online catalogue with zoomable scans where you can follow a single thread across a pattern.",
    stats: [
      { value: 612, label: "saris scanned at full resolution" },
      { value: 48, label: "countries visited the catalogue" },
      { value: 3, label: "weaving families credited on every piece" },
    ],
  },
  {
    slug: "shapla-health",
    title: "Shapla Health",
    kind: "Product design",
    year: 2024,
    client: "Shapla Health",
    services: "App design, design system",
    image: "/work/shapla.webp",
    summary: "Booking a doctor near you, built for slow connections.",
    challenge:
      "Most booking apps assume 4G and a new phone. Shapla's patients often have neither, and many are booking for a parent or a child.",
    made:
      "A booking flow of three screens that works on 2G, keeps pages under 50 KB, and lets one account book for the whole family. Fees are shown before you choose a time.",
    stats: [
      { value: 48, label: "KB per screen, on average" },
      { value: 3, label: "taps from opening to a booked slot" },
      { value: 120000, label: "bookings in the first year", format: { notation: "compact" } },
    ],
    signIn: true,
  },
  {
    slug: "night-bus",
    title: "Night Bus",
    kind: "Campaign",
    year: 2024,
    client: "Dhaka Transit Authority",
    services: "Campaign, posters, motion",
    image: "/work/nightbus.webp",
    summary: "Posters and motion telling the city that the buses now run late.",
    challenge:
      "New late-night routes were running half empty. People simply didn't know they existed.",
    made:
      "A poster series set in a tall condensed face you can read from across the road, one colour per route, and short motion pieces for the screens at bus stops.",
    stats: [
      { value: 62, label: "percent more riders after 10 pm", suffix: "%" },
      { value: 7, label: "routes, one colour each" },
      { value: 340, label: "posters across the city" },
    ],
    routes: true,
  },
  {
    slug: "sobuj-pata",
    title: "সবুজ পাতা",
    lang: "bn",
    kind: "Editorial, print and web",
    year: 2023,
    client: "Sobuj Pata magazine",
    services: "Masthead, editorial design, website",
    image: "/work/sobuj.webp",
    summary: "A Bangla gardening magazine for Dhaka's rooftops.",
    challenge:
      "Bangla type on the web often breaks: conjuncts split apart and vowel signs drift. The magazine had given up on putting its headlines online.",
    made:
      "A masthead and editorial system set in Noto Serif and Sans Bengali, and a website where every headline animates without breaking a single conjunct.",
    stats: [
      { value: 24, label: "issues designed so far" },
      { value: 18000, label: "readers a month online", format: { notation: "compact" } },
      { value: 0, label: "broken conjuncts" },
    ],
  },
];
