# Ray's EV Service website

The public site of a mobile Tesla repair shop in Southern California: [raysevservice.com](https://raysevservice.com). It uses Next.js, Sanity and Tailwind CSS, and runs on Vercel.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # the site, with the content editor at /studio
npm run check                # lint, types and tests
```

- **Change the code:** read [AGENTS.md](AGENTS.md) first.
- **Shop facts:** `src/lib/siteConfig.ts` (contact, hours) and `src/lib/serviceArea.ts` (travel fees). Values set in Sanity win.
- **Blog posts:** `npm run check:post -- draft.md` checks a draft. `-- --live` checks the published posts.
