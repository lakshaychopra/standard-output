// The editorial source list. Each entry is one feed.
//
// section: the default section for items from this feed (see SECTIONS in config.js).
// kind:    newsletter | blog | company | research | news. Shown next to the source name.
// weight:  1 (filler) to 3 (high signal). Ranking multiplies by it.
// topical: true when the feed covers many topics. Its items are reclassified by keyword.

export const SOURCES = Object.freeze([
  // Artificial intelligence
  { id: "simonw", name: "Simon Willison", site: "https://simonwillison.net", feed: "https://simonwillison.net/atom/entries/", section: "ai", kind: "blog", weight: 3 },
  { id: "importai", name: "Import AI", site: "https://importai.substack.com", feed: "https://importai.substack.com/feed", section: "ai", kind: "newsletter", weight: 3 },
  { id: "latentspace", name: "Latent Space", site: "https://www.latent.space", feed: "https://www.latent.space/feed", section: "ai", kind: "newsletter", weight: 2 },
  { id: "interconnects", name: "Interconnects", site: "https://www.interconnects.ai", feed: "https://www.interconnects.ai/feed", section: "ai", kind: "newsletter", weight: 3 },
  { id: "oneuseful", name: "One Useful Thing", site: "https://www.oneusefulthing.org", feed: "https://www.oneusefulthing.org/feed", section: "ai", kind: "newsletter", weight: 2 },
  { id: "aheadofai", name: "Ahead of AI", site: "https://magazine.sebastianraschka.com", feed: "https://magazine.sebastianraschka.com/feed", section: "ai", kind: "newsletter", weight: 3 },
  { id: "lilianweng", name: "Lil'Log", site: "https://lilianweng.github.io", feed: "https://lilianweng.github.io/index.xml", section: "ai", kind: "blog", weight: 3 },
  { id: "chiphuyen", name: "Chip Huyen", site: "https://huyenchip.com", feed: "https://huyenchip.com/feed.xml", section: "ai", kind: "blog", weight: 3 },
  { id: "openai", name: "OpenAI", site: "https://openai.com/news", feed: "https://openai.com/news/rss.xml", section: "ai", kind: "company", weight: 2 },
  { id: "deepmind", name: "Google DeepMind", site: "https://deepmind.google/discover/blog", feed: "https://deepmind.google/blog/rss.xml", section: "ai", kind: "research", weight: 2 },
  { id: "googleresearch", name: "Google Research", site: "https://research.google/blog", feed: "https://research.google/blog/rss/", section: "ai", kind: "research", weight: 2 },
  { id: "eugeneyan", name: "Eugene Yan", site: "https://eugeneyan.com", feed: "https://eugeneyan.com/rss/", section: "ai", kind: "blog", weight: 3 },
  { id: "hamel", name: "Hamel Husain", site: "https://hamel.dev", feed: "https://hamel.dev/index.xml", section: "ai", kind: "blog", weight: 3 },
  { id: "normaltech", name: "AI as Normal Technology", site: "https://www.normaltech.ai", feed: "https://www.normaltech.ai/feed", section: "ai", kind: "newsletter", weight: 3 },
  { id: "dwarkesh", name: "Dwarkesh Podcast", site: "https://www.dwarkesh.com", feed: "https://www.dwarkesh.com/feed", section: "ai", kind: "newsletter", weight: 2 },
  { id: "huggingface", name: "Hugging Face", site: "https://huggingface.co/blog", feed: "https://huggingface.co/blog/feed.xml", section: "ai", kind: "company", weight: 2 },

  // Engineering: how teams build and run software
  { id: "pragmatic", name: "The Pragmatic Engineer", site: "https://newsletter.pragmaticengineer.com", feed: "https://newsletter.pragmaticengineer.com/feed", section: "engineering", kind: "newsletter", weight: 3 },
  { id: "bytebytego", name: "ByteByteGo", site: "https://blog.bytebytego.com", feed: "https://blog.bytebytego.com/feed", section: "engineering", kind: "newsletter", weight: 2 },
  { id: "refactoring", name: "Refactoring", site: "https://refactoring.fm", feed: "https://refactoring.fm/feed", section: "engineering", kind: "newsletter", weight: 2 },
  { id: "tidyfirst", name: "Tidy First?", site: "https://tidyfirst.substack.com", feed: "https://tidyfirst.substack.com/feed", section: "engineering", kind: "newsletter", weight: 3 },
  { id: "registerspill", name: "Register Spill", site: "https://registerspill.thorstenball.com", feed: "https://registerspill.thorstenball.com/feed", section: "engineering", kind: "newsletter", weight: 3 },
  { id: "netflix", name: "Netflix Technology Blog", site: "https://netflixtechblog.com", feed: "https://netflixtechblog.com/feed", section: "engineering", kind: "company", weight: 3 },
  { id: "cloudflare", name: "Cloudflare", site: "https://blog.cloudflare.com", feed: "https://blog.cloudflare.com/rss/", section: "engineering", kind: "company", weight: 3 },
  { id: "meta", name: "Engineering at Meta", site: "https://engineering.fb.com", feed: "https://engineering.fb.com/feed/", section: "engineering", kind: "company", weight: 2 },
  { id: "github", name: "GitHub Engineering", site: "https://github.blog/engineering", feed: "https://github.blog/engineering/feed/", section: "engineering", kind: "company", weight: 2 },
  { id: "stripe", name: "Stripe", site: "https://stripe.com/blog/engineering", feed: "https://stripe.com/blog/feed.rss", section: "engineering", kind: "company", weight: 2 },
  { id: "slack", name: "Slack Engineering", site: "https://slack.engineering", feed: "https://slack.engineering/feed/", section: "engineering", kind: "company", weight: 2 },
  { id: "airbnb", name: "Airbnb Engineering", site: "https://medium.com/airbnb-engineering", feed: "https://medium.com/feed/airbnb-engineering", section: "engineering", kind: "company", weight: 2 },
  { id: "pinterest", name: "Pinterest Engineering", site: "https://medium.com/pinterest-engineering", feed: "https://medium.com/feed/pinterest-engineering", section: "engineering", kind: "company", weight: 2 },
  { id: "dropbox", name: "Dropbox Tech", site: "https://dropbox.tech", feed: "https://dropbox.tech/feed", section: "engineering", kind: "company", weight: 2 },
  { id: "shopify", name: "Shopify Engineering", site: "https://shopify.engineering", feed: "https://shopify.engineering/blog.atom", section: "engineering", kind: "company", weight: 2 },
  { id: "spotify", name: "Spotify Engineering", site: "https://engineering.atspotify.com", feed: "https://engineering.atspotify.com/feed/", section: "engineering", kind: "company", weight: 2 },
  { id: "zalando", name: "Zalando Engineering", site: "https://engineering.zalando.com", feed: "https://engineering.zalando.com/atom.xml", section: "engineering", kind: "company", weight: 2 },
  { id: "honeycomb", name: "Honeycomb", site: "https://www.honeycomb.io/blog", feed: "https://www.honeycomb.io/feed", section: "engineering", kind: "company", weight: 2 },
  { id: "fowler", name: "Martin Fowler", site: "https://martinfowler.com", feed: "https://martinfowler.com/feed.atom", section: "engineering", kind: "blog", weight: 3 },
  { id: "charity", name: "Charity Majors", site: "https://charity.wtf", feed: "https://charity.wtf/feed/", section: "engineering", kind: "blog", weight: 2 },
  { id: "jvns", name: "Julia Evans", site: "https://jvns.ca", feed: "https://jvns.ca/atom.xml", section: "engineering", kind: "blog", weight: 3 },

  // Systems: languages, databases, distributed systems, infrastructure
  { id: "danluu", name: "Dan Luu", site: "https://danluu.com", feed: "https://danluu.com/atom.xml", section: "systems", kind: "blog", weight: 3 },
  { id: "brooker", name: "Marc Brooker", site: "https://brooker.co.za/blog", feed: "https://brooker.co.za/blog/rss.xml", section: "systems", kind: "blog", weight: 3 },
  { id: "murat", name: "Metadata", site: "https://muratbuffalo.blogspot.com", feed: "https://muratbuffalo.blogspot.com/feeds/posts/default", section: "systems", kind: "blog", weight: 2 },
  { id: "hillel", name: "Computer Things", site: "https://buttondown.com/hillelwayne", feed: "https://buttondown.com/hillelwayne/rss", section: "systems", kind: "newsletter", weight: 3 },
  { id: "eatonphil", name: "Phil Eaton", site: "https://notes.eatonphil.com", feed: "https://notes.eatonphil.com/rss.xml", section: "systems", kind: "blog", weight: 2 },
  { id: "matklad", name: "matklad", site: "https://matklad.github.io", feed: "https://matklad.github.io/feed.xml", section: "systems", kind: "blog", weight: 3 },
  { id: "mitchellh", name: "Mitchell Hashimoto", site: "https://mitchellh.com", feed: "https://mitchellh.com/feed.xml", section: "systems", kind: "blog", weight: 3 },
  { id: "fasterthanlime", name: "fasterthanlime", site: "https://fasterthanli.me", feed: "https://fasterthanli.me/index.xml", section: "systems", kind: "blog", weight: 2 },
  { id: "armin", name: "Armin Ronacher", site: "https://lucumr.pocoo.org", feed: "https://lucumr.pocoo.org/feed.atom", section: "systems", kind: "blog", weight: 3 },
  { id: "rust", name: "Rust Blog", site: "https://blog.rust-lang.org", feed: "https://blog.rust-lang.org/feed.xml", section: "systems", kind: "blog", weight: 2 },
  { id: "go", name: "The Go Blog", site: "https://go.dev/blog", feed: "https://go.dev/blog/feed.atom", section: "systems", kind: "blog", weight: 2 },
  { id: "lwn", name: "LWN.net", site: "https://lwn.net", feed: "https://lwn.net/headlines/rss", section: "systems", kind: "news", weight: 2 },
  { id: "flyio", name: "Fly.io", site: "https://fly.io/blog", feed: "https://fly.io/blog/feed.xml", section: "systems", kind: "company", weight: 2 },
  { id: "tailscale", name: "Tailscale", site: "https://tailscale.com/blog", feed: "https://tailscale.com/blog/index.xml", section: "systems", kind: "company", weight: 2 },
  { id: "semianalysis", name: "SemiAnalysis", site: "https://newsletter.semianalysis.com", feed: "https://newsletter.semianalysis.com/feed", section: "systems", kind: "newsletter", weight: 3 },

  // Security
  { id: "krebs", name: "Krebs on Security", site: "https://krebsonsecurity.com", feed: "https://krebsonsecurity.com/feed/", section: "security", kind: "blog", weight: 3 },
  { id: "schneier", name: "Schneier on Security", site: "https://www.schneier.com", feed: "https://www.schneier.com/feed/atom/", section: "security", kind: "blog", weight: 2 },
  { id: "projectzero", name: "Project Zero", site: "https://googleprojectzero.blogspot.com", feed: "https://googleprojectzero.blogspot.com/feeds/posts/default", section: "security", kind: "research", weight: 3 },
  { id: "trailofbits", name: "Trail of Bits", site: "https://blog.trailofbits.com", feed: "https://blog.trailofbits.com/feed/", section: "security", kind: "company", weight: 3 },
  { id: "bleeping", name: "BleepingComputer", site: "https://www.bleepingcomputer.com", feed: "https://www.bleepingcomputer.com/feed/", section: "security", kind: "news", weight: 1 },
  { id: "riskybiz", name: "Risky Bulletin", site: "https://news.risky.biz", feed: "https://news.risky.biz/rss/", section: "security", kind: "newsletter", weight: 2 },

  // Industry: business, strategy, policy, culture
  { id: "stratechery", name: "Stratechery", site: "https://stratechery.com", feed: "https://stratechery.com/feed/", section: "industry", kind: "newsletter", weight: 3 },
  { id: "benevans", name: "Benedict Evans", site: "https://www.ben-evans.com", feed: "https://www.ben-evans.com/benedictevans?format=rss", section: "industry", kind: "blog", weight: 3 },
  { id: "platformer", name: "Platformer", site: "https://www.platformer.news", feed: "https://www.platformer.news/rss/", section: "industry", kind: "newsletter", weight: 3 },
  { id: "exponentialview", name: "Exponential View", site: "https://www.exponentialview.co", feed: "https://www.exponentialview.co/feed", section: "industry", kind: "newsletter", weight: 2 },
  { id: "lenny", name: "Lenny's Newsletter", site: "https://www.lennysnewsletter.com", feed: "https://www.lennysnewsletter.com/feed", section: "industry", kind: "newsletter", weight: 2 },
  { id: "notboring", name: "Not Boring", site: "https://www.notboring.co", feed: "https://www.notboring.co/feed", section: "industry", kind: "newsletter", weight: 2 },
  { id: "404media", name: "404 Media", site: "https://www.404media.co", feed: "https://www.404media.co/rss/", section: "industry", kind: "news", weight: 2, topical: true },
  { id: "restofworld", name: "Rest of World", site: "https://restofworld.org", feed: "https://restofworld.org/feed/latest/", section: "industry", kind: "news", weight: 2, topical: true },
  { id: "techreview", name: "MIT Technology Review", site: "https://www.technologyreview.com", feed: "https://www.technologyreview.com/feed/", section: "industry", kind: "news", weight: 2, topical: true },
  { id: "ars", name: "Ars Technica", site: "https://arstechnica.com", feed: "https://feeds.arstechnica.com/arstechnica/technology-lab", section: "industry", kind: "news", weight: 1, topical: true },
  { id: "verge", name: "The Verge", site: "https://www.theverge.com", feed: "https://www.theverge.com/rss/index.xml", section: "industry", kind: "news", weight: 1, topical: true },
  { id: "spectrum", name: "IEEE Spectrum", site: "https://spectrum.ieee.org", feed: "https://spectrum.ieee.org/feeds/feed.rss", section: "industry", kind: "news", weight: 2, topical: true },
  { id: "quanta", name: "Quanta Magazine", site: "https://www.quantamagazine.org/computer-science", feed: "https://www.quantamagazine.org/computer-science/feed/", section: "industry", kind: "news", weight: 2, topical: true },

  // Web and design
  { id: "comeau", name: "Josh W. Comeau", site: "https://www.joshwcomeau.com", feed: "https://www.joshwcomeau.com/rss.xml", section: "web", kind: "blog", weight: 3 },
  { id: "jakearchibald", name: "Jake Archibald", site: "https://jakearchibald.com", feed: "https://jakearchibald.com/posts.rss", section: "web", kind: "blog", weight: 3 },
  { id: "shadeed", name: "Ahmad Shadeed", site: "https://ishadeed.com", feed: "https://ishadeed.com/feed.xml", section: "web", kind: "blog", weight: 2 },
  { id: "smashing", name: "Smashing Magazine", site: "https://www.smashingmagazine.com", feed: "https://www.smashingmagazine.com/feed/", section: "web", kind: "news", weight: 1 },
  { id: "webdev", name: "web.dev", site: "https://web.dev/blog", feed: "https://web.dev/static/blog/feed.xml", section: "web", kind: "company", weight: 2 },
  { id: "vercel", name: "Vercel", site: "https://vercel.com/blog", feed: "https://vercel.com/atom", section: "web", kind: "company", weight: 1 },
  { id: "chromedev", name: "Chrome for Developers", site: "https://developer.chrome.com/blog", feed: "https://developer.chrome.com/static/blog/feed.xml", section: "web", kind: "company", weight: 2 },
]);
