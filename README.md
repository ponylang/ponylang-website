# ponylang-website

Source for the [Pony website](https://www.ponylang.io).

## Local preview

Search covers the guides, tutorial, patterns and blog. The build also produces RSS and JSON feeds, redirects, a sitemap and Markdown downloads for Discover, Learn, Use and FAQ.

Run these commands from the repository root with Docker BuildKit, Git and Python 3.13 or later. Use a checkout with full Git history and a fresh output directory.

```sh
preview=$(mktemp -d)
python3 scripts/build.py "$preview"
python3 tests/links.py "$preview"
python3 scripts/preview.py "$preview"
```

Open [the preview](http://127.0.0.1:4321/). Press Ctrl+C to stop the server.

The build script passes the date of the last commit to each post into Docker. The updated feeds use the Git author date. For new posts that you have yet to commit, they use the publication date. The post URL keeps the year and month from the published date in the post's time zone.

Docker downloads the locked dependencies before it runs the install and build steps without network access. Only the static files leave the build container.

### Check the preview

The link check follows links from the homepage and checks local files, heading IDs, canonical URLs, the sitemap and both pairs of feeds. To compare the output with the source files and check the export rules, run these commands in the same shell before you start the server.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright beautifulsoup4 pyyaml markdown pymdown-extensions pygments
.venv/bin/python tests/content.py "$preview"
.venv/bin/python -B tests/exports.py
```

With the server running, run the browser checks from the repository root in another terminal.

```sh
.venv/bin/python -m playwright install chromium
.venv/bin/python tests/preview.py
```

The checks use Chromium at phone and desktop widths. They also check navigation with JavaScript off.

## Reproduce the migration checks

These checks compare the unified site from [pull request #1526](https://github.com/ponylang/ponylang-website/pull/1526) with the three [original sites](#sources-for-the-migration). The test compares the posts on each archive page in order. A new post changes which posts appear on each page. For routine changes, use the [preview checks](#check-the-preview) above.

Start the preview with three local ports. The server reads `_redirects` at startup. Restart it after you rebuild.

```sh
python3 scripts/preview.py "$preview" --port 4330 --legacy
```

Port 4330 serves the unified site. Ports 4331 and 4332 simulate the old tutorial and patterns hosts. For example, open the [old tutorial introduction](http://127.0.0.1:4331/index.html#help-us). The server redirects the page. The browser handles the part of the URL after `#`. Bookmarks that move to another page based on that part need JavaScript. The full blog archive also works without JavaScript.

For a comparison, build the three MkDocs versions listed below in separate directories. Put their outputs under one directory as `website/site`, `tutorial/site` and `patterns/site`. In a second terminal, set `preview` and `legacy` to the paths of the unified build and the directory with the three old builds. Run this command from the repository root.

```sh
.venv/bin/python tests/migration.py "$preview" "$legacy" --port 4330
```

The test checks the old sitemaps, headings, redirects, post order and a sample of bookmarks in Chromium. To compare the feeds and downloads too, add `--audit DIRECTORY`. Save the four published feeds there with their original filenames. Add a tab-separated `downloads.tsv` without a header. Each row starts with the kind (`file` or `md`), the old absolute URL and the expected path on the unified site, including the leading slash.

## Deployment

Netlify builds a preview for each pull request. When you merge into `main`, Netlify builds and publishes the site at [www.ponylang.io](https://www.ponylang.io/).

Both builds use the same command in [netlify.toml](netlify.toml). Netlify installs the locked Node dependencies with pnpm. The build command installs the Python dependencies, builds the site and checks internal links before Netlify publishes `dist`. If the checkout has limited Git history, the build fetches the missing history for the updated feeds.

The preview lets you check redirects on the main site. The tutorial and patterns sites still serve their own pages. The local server simulates redirects from those sites. Test the rules on separate staging hosts before you switch those sites to redirects.

## Interested in contributing?

Please see our [contributing guidelines](CONTRIBUTING.md)

## Interacting with the community

Please make sure to read our [code of conduct](CODE_OF_CONDUCT.md).

## Sources for the migration

The build reads the guides and blog from `docs/`, the tutorial from `tutorial/docs/` and the patterns from `patterns/docs/`. The tutorial uses examples from `tutorial/code-samples/`.

Use these commits to build the three MkDocs sites for the bookmark checks.

- [ponylang/ponylang-website at `66657ee`](https://github.com/ponylang/ponylang-website/tree/66657ee8465556e8f377bda21701bd7151ea3a32) supplies `docs/`.
- [ponylang/pony-tutorial at `d00d572`](https://github.com/ponylang/pony-tutorial/tree/d00d5726a4488d33161f54c3ab8f4b7f3cfcc1fc) supplies `tutorial/` and includes the [tutorial license](tutorial/LICENSE).
- [ponylang/pony-patterns at `3a2a3a8`](https://github.com/ponylang/pony-patterns/tree/3a2a3a8ad6f5f2e690246e7aab876510838bdcdc) supplies `patterns/` under [CC BY 4.0](patterns/LICENSE.md). We adapted the navigation, layout and links for the unified site.
