# Publishing articles on a schedule

Approved articles go live on their own, one a day, at 6:00 AM New York time. Before its time an
article has no page (its address is a 404), isn't on /blog and isn't in the sitemap.

## Queue an approved article

1. Save the final article as a Markdown file, for example `approved/bench-stall.md`:

   ```markdown
   ---
   title: "Why Your Bench Stalls"
   excerpt: The one- or two-line summary shown on /blog and in Google results.
   category: training
   seoTitle: Optional shorter title for Google
   slug: optional-custom-url
   ---

   # Why Your Bench Stalls

   The article text, with ## headings, **bold**, [links](https://pubmed.ncbi.nlm.nih.gov/...) and lists.
   ```

   Only `title` is required; a leading `# Title` line works too. Without `excerpt`, the first
   paragraph is used (the script says so). Categories: training, technique, programming, mindset,
   nutrition, or any new word such as faith.

2. From the `chi_rho` folder run:

   ```bash
   npm run queue-article -- approved/bench-stall.md
   ```

   It picks the next day with no article (today if 6:00 AM hasn't passed yet), writes
   `src/content/articles/<slug>.ts` and rebuilds `src/content/articles/index.ts`. To pick the day
   yourself: `--date 2027-01-05`. Another time: `--time 07:30`.

3. Commit `src/content/articles/` and push to `main`. Deploying does not publish it; its date does.

## Other commands

- `npm run queue-article -- --list` shows everything queued and when it goes live.
- To pull an article from the queue, delete its file in `src/content/articles/`, then run
  `npm run queue-article -- --reindex`, and commit.
- To fix a typo in a queued or live article, edit the `body` text in its file and push.

## How it goes live without a deploy

- `/blog` is rendered on every request and lists only articles whose time has passed.
- Article pages and the sitemap are rebuilt at most every 5 minutes, so a 6:00 AM article is live
  by about 6:05 AM.
