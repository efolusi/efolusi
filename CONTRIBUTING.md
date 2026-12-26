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

CI runs `pnpm build` and the OpenNext Cloudflare build on every pull request; both must pass.

## License

By contributing you agree that your contributions are licensed under this repository's own licence, the Efolusi Reference License in [LICENSE](LICENSE). By contributing, you grant PT Efolusi Dunia Teknologi the right to use, change, publish and relicense your contribution. The Efolusi name and the owl mark are not covered by that licence.
