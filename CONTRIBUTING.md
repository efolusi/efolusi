# Contributing

Thanks for your interest in the Efolusi site. This repository holds the marketing site of PT Efolusi Dunia Teknologi; its source is public so people can read it and run it on their own machine, and we welcome fixes. What you may do with the code is in [LICENSE](LICENSE).

## Ground rules

- Site copy, product entries and company facts are owned by Efolusi. Please open an issue before proposing content changes.
- Code contributions (bug fixes, accessibility, performance) are welcome as pull requests.
- The site follows the [Meridian design system](https://github.com/efolusi/meridian). Use its tokens and components; do not introduce new colors, fonts or motion values.

## Working locally

```bash
pnpm install
pnpm dev           # Next.js dev server on :3000
pnpm build         # production build check
pnpm preview       # build and serve in the Cloudflare workerd runtime
```

CI runs `pnpm test`, `pnpm build`, the OpenNext Cloudflare build and the browser tests (`pnpm test:browser`, against the local Worker preview) on every pull request and on `main`; all must pass. The browser tests include an automated accessibility check of every page (axe-core, WCAG 2.2 A and AA); a serious or critical violation fails. When the browser tests fail, the run keeps their log and the preview's log as an artifact.

Two checks read the live site, so no pull request runs them. `.github/workflows/site-checks.yml` runs both once a week, and by hand before a release: `pnpm check:links` (every product address answers) and `node scripts/check-search.mjs` (robots.txt, the sitemap, no noindex, and what each sitemap page gives a search engine). The deploy does not run them, so a product site that is down cannot block an urgent release.

## License

By contributing you agree that your contributions are licensed under this repository's own licence, the Efolusi Reference License in [LICENSE](LICENSE). By contributing, you grant PT Efolusi Dunia Teknologi the right to use, change, publish and relicense your contribution. The Efolusi name and the owl mark are not covered by that licence.
