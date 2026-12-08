// The page plan of an issue, as a printed magazine would run it. Every renderer reads this plan,
// so the contents, the cover lines and the folios always agree on a page number.
//
// 1 cover, 2-3 contents, 4-5 cover story. Then each department: a feature spread that starts on a
// left-hand (even) page, then its other stories on an even number of pages. Then the wire, then the back cover.
const STORIES_PER_PAGE = 3;
const WIRE_PER_PAGE = 6;

// Splits `count` items over `pages` pages. The last pages take the extra items,
// because the first page carries the second story at a larger size.
function spread(items, pages) {
  const base = Math.floor(items.length / pages);
  const firstLonger = pages - (items.length % pages);
  return Array.from({ length: pages }, (_, i) => {
    const start = i * base + Math.max(0, i - firstLonger);
    return items.slice(start, start + base + (i >= firstLonger ? 1 : 0));
  });
}

// An even number of pages keeps the next feature on a left-hand page, if each page can still hold a story.
function storyPageCount(count) {
  const pages = Math.ceil(count / STORIES_PER_PAGE);
  return pages % 2 && count > pages ? pages + 1 : pages;
}

function departmentPages({ id, stories }, nextNumber) {
  const [feature, ...rest] = stories;
  const opener = nextNumber % 2 ? [{ kind: "opener", section: id, stories }] : [];
  const restPages = rest.length ? spread(rest, storyPageCount(rest.length)) : [];
  return [
    ...opener,
    { kind: "feature-verso", section: id, story: feature },
    { kind: "feature-recto", section: id, story: feature },
    ...restPages.map((group, i) => ({ kind: "stories", section: id, stories: group, opensSection: i === 0 })),
  ];
}

function wirePages(items) {
  const count = Math.ceil(items.length / WIRE_PER_PAGE);
  return Array.from({ length: count }, (_, i) => ({
    kind: "wire",
    items: items.slice(i * WIRE_PER_PAGE, (i + 1) * WIRE_PER_PAGE),
    start: i * WIRE_PER_PAGE + 1,
    opensSection: i === 0,
  }));
}

function plan({ lead, sections }, wireItems) {
  const opening = [
    { kind: "cover" },
    { kind: "contents-verso" },
    { kind: "contents-recto" },
    ...(lead ? [{ kind: "lead-verso", story: lead }, { kind: "lead-recto", story: lead }] : []),
  ];
  const body = sections
    .filter((s) => s.stories.length)
    .reduce((pages, section) => [...pages, ...departmentPages(section, opening.length + pages.length + 1)], []);
  return [...opening, ...body, ...wirePages(wireItems), { kind: "back" }];
}

function storiesOn(page) {
  if (page.kind === "stories") return page.stories;
  if (page.story && page.kind !== "feature-recto" && page.kind !== "lead-recto") return [page.story];
  return [];
}

// Returns the numbered pages, each story's page, each department's first page, and the wire's first page.
export function paginate(parts, wireItems) {
  const pages = plan(parts, wireItems).map((page, i) => ({ ...page, number: i + 1 }));
  const story = new Map(pages.flatMap((page) => storiesOn(page).map((s) => [s.id, page.number])));
  const section = new Map();
  pages.filter((p) => p.section).forEach((p) => section.has(p.section) || section.set(p.section, p.number));
  const wire = pages.find((p) => p.kind === "wire")?.number ?? null;
  return { pages, story, section, wire, last: pages.length };
}
