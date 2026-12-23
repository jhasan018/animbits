// Run with: npm test   (builds first, then checks dist/utils.js)
import { splitGraphemes, splitWords } from "../dist/utils.js";

const cases = {
  "ক্ষমা": ["ক্ষ", "মা"], // conjunct + vowel sign
  "বাংলাদেশ": ["বাং", "লা", "দে", "শ"],
  "স্বাধীনতা": ["স্বা", "ধী", "ন", "তা"],
  "নাও।": ["না", "ও", "।"],
  "हिन्दी": ["हि", "न्दी"], // Devanagari
  "👩🏽‍💻a": ["👩🏽‍💻", "a"], // skin tone + ZWJ sequence
  "🇧🇩🇺🇸!": ["🇧🇩", "🇺🇸", "!"], // flags
};

let failures = 0;
const check = (label) => {
  for (const [text, want] of Object.entries(cases)) {
    const got = splitGraphemes(text);
    const ok = JSON.stringify(got) === JSON.stringify(want) && got.join("") === text;
    if (!ok) {
      failures++;
      console.error(`FAIL ${label}: ${text} -> ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
    }
  }
};

check("Intl.Segmenter");
// Older browsers without Intl.Segmenter must give the same result.
const Segmenter = Intl.Segmenter;
delete Intl.Segmenter;
check("fallback");
Intl.Segmenter = Segmenter;

const words = splitWords("শুভ নববর্ষ, বন্ধুরা!");
if (words.map((w) => w.text).join("") !== "শুভ নববর্ষ, বন্ধুরা!" || words.filter((w) => w.isWord).length !== 3) {
  failures++;
  console.error("FAIL splitWords", JSON.stringify(words));
}

if (failures) process.exit(1);
console.log(`segment: all ${Object.keys(cases).length * 2 + 1} checks passed`);
