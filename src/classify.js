// Moves items from general news feeds into the section that fits their headline,
// and drops shopping and promotional posts.

// Names and acronyms match case-sensitively, so "AI" never matches "ai" or "Grok" never matches "grok".
// Common words match in any case, because feeds title-case their headlines.
const RULES = Object.freeze([
  { section: "security", patterns: [/\b(hack(s|ed|ers?|ing)?|breach(es|ed)?|ransomware|malware|vulnerabilit(y|ies)|exploit(s|ed)?|CVE-\d+|phishing|spyware|zero-day|cyber\w*|botnet|backdoor|infostealer|surveillance|encryption)\b/gi] },
  {
    section: "ai",
    patterns: [
      /\b(AI|A\.I\.|AGI|LLMs?|GPT[-\w]*|ChatGPT|OpenAI|Anthropic|Claude|Gemini|DeepMind|DeepSeek|Llama|Mistral|Copilot|Grok|xAI)\b/g,
      /\b(chatbots?|machine learning|deep learning|neural|agentic|frontier models?|language models?)\b/gi,
    ],
  },
  { section: "systems", patterns: [/\b(chips?|semiconductors?|GPUs?|TSMC|Nvidia|Intel|AMD|Linux|kernel|data ?cent(er|re)s?|Rust|database|compiler|quantum|supercomputer|RISC-V|ARM)\b/gi] },
  {
    section: "web",
    patterns: [/\b(Chrome|Firefox|Safari|WebKit|CSS|JavaScript|HTML)\b/g, /\b(browsers?|web standards?)\b/gi],
  },
]);

const hitsFor = (rule, text) => rule.patterns.reduce((sum, pattern) => sum + (text.match(pattern)?.length ?? 0), 0);

// A bare "deal" is business news (mergers, licensing), so only shopping phrases count.
const PROMOTIONAL = /\b(best .{0,40}?deals|deals? of the (day|week)|deal alert|on sale|\d+% off|gift guide|best .{1,40} (to buy|for \d{4})|coupon|promo code|Black Friday|Cyber Monday|Prime Day|sponsored)\b/i;

// Routine notices that are not stories.
const ROUTINE = /^(Security updates for \w+day|Kernel prepatch \S+|(\w+ more )?stable kernel updates|This week in \w+|Weekly (roundup|digest))\b|Wallpapers Edition/i;

export function isPromotional(item) {
  return PROMOTIONAL.test(item.title) || ROUTINE.test(item.title);
}

export function classify(item, source) {
  if (!source.topical) return source.section;
  const text = `${item.title} ${item.categories.join(" ")}`;
  const scored = RULES.map((rule) => ({ section: rule.section, hits: hitsFor(rule, text) }));
  const best = scored.reduce((a, b) => (b.hits > a.hits ? b : a));
  return best.hits > 0 ? best.section : source.section;
}
