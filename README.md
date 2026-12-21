# ponylang-website

Source for the [Pony website](https://www.ponylang.io).

## How the site builds

The guides and blog live in `docs/`. The Tutorial lives in `tutorial/docs/` and includes examples from `tutorial/code-samples/`. Patterns live in `patterns/docs/`. See the [Tutorial license](tutorial/LICENSE) and the [Patterns license](patterns/LICENSE.md).

Astro loads all three source trees into one [content collection](src/content.config.js). The loader maps source files to published URLs and expands Tutorial samples. Astro renders the Markdown and builds the pages, feeds, sitemap, redirects, and Markdown downloads. Pagefind indexes the finished pages for search.

Shiki uses the [Pony grammar from the VS Code extension](https://github.com/ponylang/vscode-extension/blob/d30116ac7d974daa4b38ecdc8af0d962a2a8529f/pony.tmLanguage). To update the [local copy](src/grammar/pony.json), convert the plist to JSON, set `name` to `pony`, and update the link and [license](src/grammar/LICENSE).

## Local preview

Use Git, Python 3.13 or later, and Docker with BuildKit. The Python launcher passes Git history to Docker. Docker supplies Node and pnpm and runs the export tests. The tests and the site build run without network access after pnpm installs the dependencies. Use a checkout with full Git history. The feeds for recently updated posts use the Git author date of each post’s last commit. New, uncommitted posts use their publication date.

Run these commands from the repository root in a shell such as Bash.

```sh
preview=$(mktemp -d)
python3 scripts/build.py "$preview" &&
  python3 tests/links.py "$preview" &&
  python3 scripts/preview.py "$preview"
```

Open [the local preview](http://127.0.0.1:4321/). Press Ctrl+C to stop the server. After editing, run the same commands to build and serve a fresh copy.

The link checker validates internal destinations, heading anchors, the sitemap, and the feeds. GitHub runs the build and link check on pull requests.

## Content and export checks

After changing content or navigation, run the link check from [Local preview](#local-preview) and the content check below. The content check verifies Tutorial samples, post URLs, Markdown downloads, and the `llms` files.

Stop the preview and run these commands in the same shell, where `$preview` is set. The virtual environment supplies the packages for the content check.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install beautifulsoup4 markdown pyyaml
.venv/bin/python tests/content.py "$preview"
```

To run the export tests separately, use Node 22.23.4 or later with Corepack.

```sh
corepack pnpm install --frozen-lockfile --ignore-scripts
node --test tests/exports.test.js
```

## Browser checks

Run browser checks after changing layouts or browser behavior. If the preview server is stopped, restart it with `python3 scripts/preview.py "$preview"` in the shell where `$preview` is set. Run the browser commands from the repository root in another terminal.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright
.venv/bin/python -m playwright install --only-shell chromium
.venv/bin/python tests/preview.py
```

The browser suite covers narrow and wide viewports. It also checks navigation with JavaScript off. If Chromium cannot start because Linux system libraries are missing, see [Playwright’s system dependency instructions](https://playwright.dev/python/docs/browsers#install-system-dependencies).

## Deployment

Netlify builds a preview for each pull request. Open the Netlify deploy preview from the pull request checks. A merge into `main` triggers a production build for [www.ponylang.io](https://www.ponylang.io/).

Preview and production deploys use [netlify.toml](netlify.toml). Netlify publishes `dist/` after the build and link check succeed.

See the [contributing guidelines](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).
