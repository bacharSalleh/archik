# Contributing to archik

Thank you for helping. This page is short. The [README](./README.md) has the details.

## Set up

You need Node.js 20 or newer, `git` and `npm`.

```bash
git clone https://github.com/bacharSalleh/archik.git
cd archik
npm install
npm run dev          # canvas at http://localhost:5173
```

See [Run from source](./README.md#run-from-source) for all commands.

## Branch flow

- `develop` is for work. Make your branch from `develop`.
- Open your pull request into `develop`.
- `main` is for releases only. See [.github/RELEASING.md](./.github/RELEASING.md).

## Before you open a pull request

Run these and make sure they pass:

```bash
npm run typecheck
npm test
npm run build
node bin/archik.js validate    # after any change to .archik/*.archik.yaml
```

If you add, remove or rewire a node or edge, update `.archik/main.archik.yaml` too.

## Commits and pull requests

- Use conventional commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- Make one logical change per pull request.
- Fill in the [pull request template](./.github/PULL_REQUEST_TEMPLATE.md).

## Add a theme

Follow the steps in [Add a theme](./README.md#add-a-theme) in the README.

## Report problems

- Bugs and ideas: open an issue with the matching template.
- Security problems: do not open a public issue. See [SECURITY.md](./SECURITY.md).

## License

Your contribution uses the [MIT License](./LICENSE).
