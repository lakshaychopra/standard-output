<img src="assets/icon.svg" width="64" height="64" alt="">

# Standard Output

Standard Output is a daily technology magazine. Each morning at 05:00 UTC, a GitHub Actions job reads 78 feeds from engineers, researchers, newsletters and newsrooms. The job selects about 40 stories, writes the edition to `data/editions/<date>.json`, and publishes a static site to GitHub Pages.

The site has no server, no database and no tracking. One small script, `site/book.js`, opens an issue as a book. Without the script, the pages stack and read from top to bottom. Every edition stays in the repository, so the archive is the git history.

## What an edition contains

An edition is set as a run of magazine pages. Each page ends with a folio: the page number, the magazine name and the issue date. `src/render/pagination.js` gives each story its page number.

On a screen at least 900 pixels wide and 620 pixels tall, the issue opens as a book. You see two pages at a time and turn them with the arrow keys, the buttons under the book, a swipe, or a click on the outer edge of a page. The address keeps the page number, so a link to `#page-18` opens that spread. On a phone, and in print, the pages stack.

- The cover: the masthead, the lead headline and four cover lines with page numbers, in the color of the weekday.
- The contents: a spread with the editor's note on the left and every department, with its feature and page number, on the right.
- The cover story: a two-page spread with the headline on the issue color.
- Six departments: Machine intelligence, Engineering, Systems, Security, Industry and The web. Each department opens with a feature spread: a picture or the department name on the left, the feature on the right. Pages of one to three stories follow. Each department has 5 to 7 stories.
- The wire: the twelve links that Hacker News and Lobsters discuss most, with four places kept for Lobsters, on six per page.
- The back cover: the time of the next issue and the links to the archive, the sources and the feed.
- An archive page, a sources page, and an Atom feed at `/feed.xml`.

## How the selection works

1. The job fetches every feed in `src/sources.js`, ten at a time.
2. It drops shopping posts and routine notices, such as weekly security update lists.
3. It moves each item from a general news feed to the section that its headline names.
4. It scores each story: source weight, decayed by age, plus a lift for discussion on Hacker News and Lobsters.
5. It drops any link that ran in the last 14 editions, in a section or on the wire.
6. It fills each section with stories from the last 48 hours. If a section has fewer than five, it adds older stories, up to ten days old.
7. It limits each source to two stories per section.

The rules are in `src/rank.js`. The numbers are in `EDITION` in `src/config.js`.

If the edition has any of these problems, the build fails:

- It has fewer than 15 stories.
- It has fewer than 4 filled sections.
- It has no lead story.
- Fewer than half of the feeds answered.

If the build fails, the previous edition stays online.

## Sources

The 78 feeds are in `src/sources.js`. The sources page of the site lists each feed with its status on the day of the edition.

- Machine intelligence: 16 feeds, for example Simon Willison, Import AI and Interconnects.
- Engineering: 21 feeds, for example The Pragmatic Engineer, Cloudflare and Julia Evans.
- Systems: 15 feeds, for example Dan Luu, LWN.net and SemiAnalysis.
- Security: 6 feeds, for example Krebs on Security, Project Zero and Trail of Bits.
- Industry: 13 feeds, for example Stratechery, 404 Media and Rest of World.
- The web: 7 feeds, for example Josh W. Comeau, Jake Archibald and web.dev.

To add a feed, add one entry to `src/sources.js`. Then run `npm run probe` to make sure that the feed answers and parses.

## Run it locally

You need Node.js 22 or later.

```sh
npm ci --ignore-scripts
npm run build      # fetch the feeds, write today's edition, render dist/
npm run serve      # serve dist/ at http://localhost:4321
```

Other commands:

- `npm run build:offline` renders `dist/` from the stored editions, with no network access.
- `npm run probe` fetches every feed and reports the feeds that fail.
- `npm test` runs the tests. To replay a failed property test, set the seed that it printed: `SEED=<n> npm test`.

## Optional: written standfirsts

A standfirst (dek) is the one-sentence summary under a headline. If you set the `ANTHROPIC_API_KEY` environment variable, the build asks Claude (`claude-opus-5-5`) for standfirsts. Claude writes one for the lead, each cover line, and the top two stories of each section. Server-side fallback is on, so an overloaded model does not stop the request. The build rejects any dek that is not a single plain sentence of 6 to 40 words.

If the key is not set, or the request fails, each story shows a short excerpt from its feed. The edition is still published.

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. In Settings, Pages, set Source to GitHub Actions.
3. Optional: in Settings, Secrets and variables, Actions, add the `ANTHROPIC_API_KEY` secret.
4. In the Actions tab, run the Daily edition workflow once by hand.

After that, the workflow `.github/workflows/daily.yml` runs every day at 05:00 UTC. It runs the tests, builds the edition, commits it to `data/editions`, and deploys the site. The workflow reads the site URL and the base path from GitHub Pages, so a project page and a custom domain both work.

## Change the name

The name, tagline and first issue date are in `SITE` in `src/config.js`. No other file hard-codes the name. The issue number counts days from `SITE.firstIssue`.

## Project layout

- `src/sources.js` holds the editorial source list.
- `src/edition.js` fetches, classifies and composes one edition.
- `src/rank.js` scores and selects the stories.
- `src/signals.js` reads Hacker News and Lobsters.
- `src/summarize.js` writes the optional standfirsts.
- `src/render/` renders the pages. Every value from a feed passes through the escaping `html` template in `src/render/html.js`.
- `site/` holds the static files. `base.css` styles the shell and the inner pages. `issue.css` styles the pages of an issue. `book.css` and `book.js` open the issue as a book.
- `data/editions/` holds one JSON file per day.
