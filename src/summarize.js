// Optional: Claude writes a one-sentence dek for the stories at the top of the edition.
// Runs only when ANTHROPIC_API_KEY is set. Any failure leaves the feed excerpts in place.
import Anthropic from "@anthropic-ai/sdk";
import { excerpt } from "./text.js";

const MODEL = "claude-opus-5-5";
const STORIES_PER_SECTION = 2;

const SYSTEM = [
  "You are the copy desk of a daily technology magazine for working engineers.",
  "For each story you receive a headline and the opening of the article as published in its feed.",
  "Write one dek per story: a single plain sentence of 14 to 26 words that says what the piece actually reports or argues.",
  "Use only facts present in the text you were given. If the text is too thin to say more than the headline, restate the headline's claim plainly.",
  "No hype, no questions, no exclamation marks, no 'In this post', no 'The author'. Do not start with the source name.",
].join(" ");

const FORMAT = Object.freeze({
  type: "json_schema",
  schema: {
    type: "object",
    properties: {
      deks: {
        type: "array",
        items: {
          type: "object",
          properties: { n: { type: "integer" }, dek: { type: "string" } },
          required: ["n", "dek"],
          additionalProperties: false,
        },
      },
    },
    required: ["deks"],
    additionalProperties: false,
  },
});

// The stories readers see first: the lead, the cover lines, and the top of each section.
export function storiesToDek(selection) {
  const picked = [selection.lead, ...selection.coverLines, ...selection.sections.flatMap((s) => s.stories.slice(0, STORIES_PER_SECTION))];
  const byId = new Map(picked.filter(Boolean).map((story) => [story.id, story]));
  return [...byId.values()];
}

// Feed text is untrusted: escaped, so a headline cannot close its tag and add a story.
const escapeXml = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function promptFor(stories) {
  return stories
    .map((story, n) => `<story n="${n}">\n<headline>${escapeXml(story.title)}</headline>\n<source>${escapeXml(story.sourceName)}</source>\n<text>${escapeXml(excerpt(story.summary, 160))}</text>\n</story>`)
    .join("\n\n");
}

// A dek must be one modest sentence. Anything else is discarded rather than printed.
export function cleanDek(raw) {
  const dek = String(raw ?? "").replace(/\s+/g, " ").trim();
  const words = dek.split(" ").length;
  return words >= 6 && words <= 40 && !/[<>]/.test(dek) ? dek : null;
}

export function applyDeks(selection, deksById) {
  const withDek = (story) => (story && deksById.has(story.id) ? { ...story, dek: deksById.get(story.id) } : story);
  return {
    ...selection,
    lead: withDek(selection.lead),
    coverLines: selection.coverLines.map(withDek),
    sections: selection.sections.map((section) => ({ ...section, stories: section.stories.map(withDek) })),
  };
}

async function requestDeks(client, stories) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: "low", format: FORMAT },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [{ role: "user", content: promptFor(stories) }],
  });
  if (response.stop_reason === "refusal") throw new Error("the model declined the request");
  if (response.stop_reason === "max_tokens") throw new Error("the response was cut off at max_tokens");
  const text = response.content.find((block) => block.type === "text")?.text ?? "";
  return JSON.parse(text).deks;
}

function describe(error) {
  if (error instanceof Anthropic.RateLimitError) return "rate limited";
  if (error instanceof Anthropic.APIError) return `API error ${error.status ?? ""}: ${error.message}`.slice(0, 200);
  return String(error?.message ?? error).slice(0, 200);
}

// Returns an enrich function for buildEdition, or the identity when no key is configured.
export function dekWriter({ apiKey = process.env.ANTHROPIC_API_KEY, log = console } = {}) {
  if (!apiKey) return async (selection) => selection;
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 120_000 });
  return async (selection) => {
    const stories = storiesToDek(selection);
    try {
      const deks = await requestDeks(client, stories);
      const pairs = deks.map(({ n, dek }) => [stories[n]?.id, cleanDek(dek)]).filter(([id, dek]) => id && dek);
      log.info(`deks: ${pairs.length} of ${stories.length} written by ${MODEL}`);
      return applyDeks(selection, new Map(pairs));
    } catch (error) {
      log.warn(`deks: skipped, ${describe(error)}`);
      return selection;
    }
  };
}
