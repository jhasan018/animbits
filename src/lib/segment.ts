/**
 * Text splitting that keeps real characters whole.
 *
 * Splitting with `Array.from(text)` or `text.split("")` breaks Bangla, Hindi and other Indic
 * scripts apart: a conjunct like "ক্ষ" is three code points (ক + ্ + ষ) and a vowel sign like
 * "ি" is a separate code point that must stay on its letter. Emoji with skin tones or ZWJ
 * sequences break the same way. These helpers split by grapheme cluster (what a reader sees
 * as one character), using the browser's Intl.Segmenter, plus an explicit rule that keeps
 * Indic conjuncts together on engines whose data predates Unicode 15.1.
 */

// Virama (hasanta) code points of the Indic scripts: a consonant after one joins the cluster.
const VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA\u1039\u17D2]$/;
// Combining marks (vowel signs, nasalisation, nukta…), ZWJ, and variation selectors stay on the previous cluster.
const JOINS_PREVIOUS = /^[\p{M}\u200D\uFE00-\uFE0F]/u;
const LETTER = /^\p{L}/u;
// Emoji skin-tone modifiers stay on their emoji; two regional-indicator letters make one flag.
const EMOJI_MODIFIER = /^\p{Emoji_Modifier}/u;
const REGIONAL = /^[\u{1F1E6}-\u{1F1FF}]$/u;

type SegmenterLike = { segment(input: string): Iterable<{ segment: string }> };

function getSegmenter(granularity: "grapheme" | "word", locale?: string): SegmenterLike | null {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => SegmenterLike }).Segmenter;
  if (!Seg) return null;
  try {
    return new Seg(locale, { granularity });
  } catch {
    return null;
  }
}

/** Merge clusters that a reader sees as one character but older engines split. */
function mergeClusters(parts: string[]): string[] {
  const out: string[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    const joins =
      prev !== undefined &&
      (JOINS_PREVIOUS.test(p) ||
        EMOJI_MODIFIER.test(p) ||
        (VIRAMA.test(prev) && LETTER.test(p)) ||
        prev.endsWith("\u200D") ||
        (REGIONAL.test(prev) && REGIONAL.test(p)));
    if (joins) {
      out[out.length - 1] = prev + p;
    } else {
      out.push(p);
    }
  }
  return out;
}

/**
 * Split text into user-perceived characters.
 * @example splitGraphemes("ক্ষমা") // ["ক্ষ", "মা"]
 */
export function splitGraphemes(text: string, locale?: string): string[] {
  const seg = getSegmenter("grapheme", locale);
  const parts = seg ? Array.from(seg.segment(text), (s) => s.segment) : Array.from(text);
  return mergeClusters(parts);
}

/**
 * Split text into words and the spaces/punctuation between them, keeping every character.
 * Joining the result gives back the original text.
 */
export function splitWords(text: string, locale?: string): { text: string; isWord: boolean }[] {
  const seg = getSegmenter("word", locale) as unknown as {
    segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
  } | null;
  if (seg) {
    return Array.from(seg.segment(text), (s) => ({ text: s.segment, isWord: !!s.isWordLike }));
  }
  return text.split(/(\s+)/).filter(Boolean).map((t) => ({ text: t, isWord: !/^\s+$/.test(t) }));
}
