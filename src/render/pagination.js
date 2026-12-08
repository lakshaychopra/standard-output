// Page numbers for the issue, as a printed magazine would run them.
// Cover 1, contents 2-3, cover story 4-5, then each department in order, then the wire.
// A sheet is one rendered block of the issue. It can cover several printed pages, so its folio prints a range.
const FIRST_INSIDE_PAGE = 4;
const SPREAD = 2;
const BRIEFS_PER_PAGE = 4;
const WIRE_ITEMS_PER_PAGE = 8;

// A feature takes a spread, the second story a page, and the briefs share pages.
function departmentPages(stories, first) {
  const [feature, second, ...briefs] = stories;
  const afterFeature = first + SPREAD;
  const briefsStart = second ? afterFeature + 1 : afterFeature;
  const entries = [
    [feature.id, first],
    ...(second ? [[second.id, afterFeature]] : []),
    ...briefs.map((story, i) => [story.id, briefsStart + Math.floor(i / BRIEFS_PER_PAGE)]),
  ];
  const next = briefsStart + Math.ceil(briefs.length / BRIEFS_PER_PAGE);
  return { entries, range: { first, last: next - 1 }, next };
}

function wireRange(wireCount, first) {
  if (!wireCount) return null;
  return { first, last: first + Math.ceil(wireCount / WIRE_ITEMS_PER_PAGE) - 1 };
}

// Returns, for each story id, its page; for each sheet id ("lead", a section id, "wire"), its page range.
export function paginate({ lead, sections }, wireCount) {
  const story = new Map();
  const sheet = new Map();
  const section = new Map();
  let next = FIRST_INSIDE_PAGE;
  if (lead) {
    story.set(lead.id, next);
    sheet.set("lead", { first: next, last: next + SPREAD - 1 });
    next += SPREAD;
  }
  for (const s of sections.filter((part) => part.stories.length)) {
    const pages = departmentPages(s.stories, next);
    pages.entries.forEach(([id, page]) => story.set(id, page));
    section.set(s.id, next);
    sheet.set(s.id, pages.range);
    next = pages.next;
  }
  const wire = wireRange(wireCount, next);
  if (wire) sheet.set("wire", wire);
  return { story, section, sheet, wire: wire?.first ?? null, last: wire?.last ?? next - 1 };
}
