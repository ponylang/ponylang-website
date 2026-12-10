# Contributing to the Pony website

Hi there! Thanks for your interest in contributing to the Pony website.

One of the best ways to contribute to Pony is to write your own Pony tools and libraries and help grow the community. See the [Use](https://www.ponylang.io/use/) section of the Pony website for tools that support building with Pony.

Please note, that by submitting any content to the Pony website you are agreeing that it can be licensed under our [license](LICENSE.md). Furthermore, you are testifying that you own the copyright to the submitted content and indemnify the Pony developers from any copyright claim that might result from your not being the authorized copyright holder.

## AI-assisted contributions

We appreciate contributions, whatever the source. Many of us use AI tools ourselves.

If you are using AI tools to help contribute, the most useful thing you can give us is a good discussion or a well-researched, triaged issue, and leave the implementation to us. Verify your claims and reproductions yourself before posting rather than pasting unverified AI output.

You are still welcome to open pull requests. If you want Pony-specific reference material for your AI tools, we publish a set of skills at [ponylang/llm-skills](https://github.com/ponylang/llm-skills) that includes language and library reference information.

We ask that you disclose AI assistance when you open a PR. Whatever tools you used, you need to stand behind the code and be able to explain why your PR looks the way it does. Low-effort PRs will be closed, possibly without comment. Opening low-effort PRs more than once can get you banned.

Given what AI agents can do now, the quality bar for getting changes merged is much higher than it used to be. We use agents as part of our review process, and those reviews find a lot of issues. That can be a humbling experience, even for experienced contributors. Don't let the volume of findings scare you off. We are happy to invest the time to work with motivated people on the [Pony Zulip](https://ponylang.zulipchat.com/). What we aren't interested in doing is teaching an agent.

## mkdocs

The Pony website is generated using [mkdocs], a static website generator. If you are making larger changes to the site, you will need to install `mkdocs` and its plugins locally to verify your changes are working.

## Ponylang.io hosting

Ponylang.io is hosted using [Netlify].

## Deploying the website

Any update to the `main` branch kicks off a build process on Netlify that will result in the website being updated. Previews of changes are available via our PR process.

Netlify offers "deploy previews" that allow you to view the results of a PR before it goes live. Each PR will kick off the creation of a preview you can use to view changes before merging. The Netlify preview is available as part of the PR as a "check".

To see the preview, on the PR page select `Show all checks` and then click `Details` next to `deploy/netlify - Deploy preview is ready!`

## Developing locally with mkdocs

To do larger changes, you'll want to build the site locally so you can test your changes. The site depends on several mkdocs plugins pinned in `requirements.txt`. Install them in a virtualenv:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Then start the local dev server:

```bash
mkdocs serve
```

This starts a local webserver at `http://localhost:8000` that rebuilds pages as you edit them.

Once you are happy with your changes, commit them and submit a PR. Before doing that, please read the following 'How to submit a pull request' section.

## How to submit a pull request

Once your content is done, please open a pull request against this repo with your changes. Based on the state of your particular PR, a number of requests for change might be requested:

* Changes to the content
* Changes to where the content is stored in the repo
* Changes to how the content falls into the overall site organization
* Changes to make sure that new content works across a variety of devices

Be sure to keep your PR to a single topic or logical change. If you are working on multiple changes, make sure they are each on their own branch and that before creating a new branch that you are on the main branch (others multiple changes might end up in your pull request). To repeat, each PR should be for a single logical change. We request that you create good commit messages as laid out in ['How to Write a Git Commit Message'](http://chris.beams.io/posts/git-commit/).

If your PR is for a single logical change (which it should be) but spans multiple commits, we'll squash them into a single commit when we merge. Please make sure your first comment is the message we should use as the final commit message.

## Relative vs Absolute links

Favor relative links for any content on ponylang.io. Absolute links that point to `https://www.ponylang.io` don't play well with Netlify deploy previews. Absolute links will redirect you off the preview website and onto the live website. For this reason, relative links are preferred.

Write internal links as paths relative to the current file, such as `../contribute/lwip.md`. Don't start a link with `/`. `mkdocs build` warns about those links.

[mkdocs]: https://www.mkdocs.org/
[Netlify]: https://www.netlify.com/
