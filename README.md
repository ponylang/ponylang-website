# ponylang-website

Source for the [Pony website](https://www.ponylang.io).

## How the site builds

The guides and blog live in `docs/`. The Tutorial lives in `tutorial/docs/` and includes examples from `tutorial/code-samples/`. Patterns live in `patterns/docs/`. See the [Tutorial license](tutorial/LICENSE) and the [Patterns license](patterns/LICENSE.md).

Astro loads all three source trees into one [content collection](src/content.config.js). The loader maps source files to published URLs and expands Tutorial samples. Astro renders the Markdown and builds the pages, feeds, sitemap, redirects, and Markdown downloads. Pagefind indexes the finished pages for search.

Shiki uses the [Pony grammar from the VS Code extension](https://github.com/ponylang/vscode-extension/blob/d30116ac7d974daa4b38ecdc8af0d962a2a8529f/pony.tmLanguage). To update the [local copy](src/grammar/pony.json), convert the plist to JSON, set `name` to `pony`, and update the link and [license](src/grammar/LICENSE).

## Adding or moving a page

When you add a guide or lesson, add it to the navigation for that part of the site.

- For a guide in `docs/`, use the published path without the leading or trailing slash in [scripts/navigation.yml](scripts/navigation.yml). For example, the entry for [Getting Help](docs/learn/getting-help.md) uses `learn/getting-help`.
- For the Tutorial or Patterns, edit [tutorial/nav.yml](tutorial/nav.yml) or [patterns/nav.yml](patterns/nav.yml). Use the Markdown path relative to that section’s `docs/` directory. For example, the entry for [Classes](tutorial/docs/types/classes.md) uses `types/classes.md`. Keep the overview first in each chapter.

If you move a page, update the links to it. If its published URL changes, add a redirect from the old URL in [docs/_redirects](docs/_redirects). Remember to redirect the old Markdown download too, if the page has one.

## Local preview

Use Git and Docker with BuildKit. You need the full Git history because the feeds for recently updated posts use the author date of each post’s last commit. New, uncommitted posts use their publication date.

From the repository root, run the following command in a shell such as Bash.

```sh
sh scripts/build.sh --preview
```

Open [the local preview](http://127.0.0.1:4321/). Press Ctrl+C to stop the server. After editing, run the command again to build and serve a fresh copy.

## Content and export checks

The [local preview](#local-preview) runs the export tests and the link and content checks before it starts the server. To run the same checks and save the site without starting the server, export it to an empty directory.

```sh
output=$(mktemp -d)
sh scripts/build.sh "$output"
```

GitHub runs the same Docker build on pull requests. Docker supplies Node and pnpm. After pnpm downloads the dependencies, the build and checks run without network access.

The link checker verifies internal destinations, heading anchors, the sitemap, and the feeds. The content checker verifies Tutorial samples, post URLs, Markdown downloads, and the `llms` files.

To build and run the checks outside Docker, use Node 22.23.4 or later with Corepack.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
node --test tests/*.test.js
corepack pnpm build
node tests/links.js dist
node tests/content.js dist
node scripts/preview.js dist
```

## Browser checks

Run browser checks after changing layouts or browser behavior. Start the [local preview](#local-preview). In another terminal, use Node and Corepack to run these commands from the repository root.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm exec playwright install --only-shell chromium
node tests/preview.js
```

The browser suite covers narrow and wide viewports. It also checks navigation with JavaScript off. Set `PREVIEW_URL` to the origin of another preview, such as `http://127.0.0.1:4330`. To use an existing Chromium installation, set `CHROMIUM` to the path of its executable. If Linux system libraries are missing, see [Playwright’s system dependency instructions](https://playwright.dev/docs/browsers#install-system-dependencies).

To check old bookmarks, run `corepack pnpm build` to create `dist`. Start the preview with `node scripts/preview.js dist --legacy --port 4330`. This command serves the main site and redirects for the former Tutorial and Patterns sites on three consecutive ports. Run `node tests/migration.js dist` in another terminal.

If you have copies of the old sites, pass the directory that contains `website/site`, `tutorial/site`, and `patterns/site` as the second argument. This checks the old sitemaps, heading IDs, and blog listings. It reports differences even when a generated heading ID changed intentionally. Add `--audit DIRECTORY` to compare the four saved feeds and the downloads in `downloads.tsv`.

## Deployment

On a pull request targeting `main`, look for the Netlify deploy preview in the pull request checks. A merge into `main` triggers a production build for [www.ponylang.io](https://www.ponylang.io/).

Preview and production deploys use [netlify.toml](netlify.toml). Netlify publishes `dist/` after the build and link check succeed.

See the [contributing guidelines](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).
