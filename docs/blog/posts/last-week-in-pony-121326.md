---
draft: false
authors:
  - seantallen
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - December 13, 2026"
slug: "last-week-in-pony---december-13-2026"
description: "I turned a bunch of agents loose on ponyc to find bugs. Now I get to figure out how to fix them."
date: 2026-12-13T07:00:00-04:00
---

Man, this has been an exhausting week. As you will read in our highlight item of the week, there has been a lot of deep thinking that I brought on myself by telling agents to find bugs. Here's my advice. Don't do that unless you are mentally geared up for the humbling you are going to get. And also, that you have the mentally energy to start working on them. But hey, you know what helps with that? A little [Crimson & Clover](https://www.youtube.com/watch?v=XS0niyiKlcw). Over and over.

<!-- more -->

## OMG, Fixing Bugs

Not long back, I set loose a number of agents on the ponyc codebase with the mission "find bugs". Many bugs were found. Some serious, some not-so-serious. A number of cases of unsoundness were found in the type system and also some in the runtime.

To fix the type system related problems, I've been creating a "poor man's language spec" that is currently coupled with general "how we build software" principles. You can check it out in the [`design` folder](https://github.com/ponylang/ponyc/tree/main/design) of the ponyc repo.

This is creating a ton of churn. Inconsistent application of rules is being fixed. Rules that weren't consistent with one another were causing some unsoundness to be allowed into the type system. Most of the problems are what I would call "edge cases", but that doesn't really matter. Any unsoundness or runtime bug that can lead to unsafe code executing needs to be fixed.

The changelog and the breaking changes in the next couple ponyc releases are going to be huge. The agents were very effective in finding problems big and small. And I'll admit to you, I'm not exactly looking forward to figuring out what the sound way to define how intersection types interact with uninhabited types should be. But it needs to be done.

## Items of Note

### Office Hours and the Pony Development Sync Have Moved

We've moved [Office Hours](https://meet.google.com/obx-ajks-kfr) and the [Pony Development Sync](https://meet.google.com/kpr-kuyo-xhx) to Google Meet. If you subscribed to either calendar, you'll need to subscribe again. Copy the new [Office Hours calendar](https://calendar.google.com/calendar/ical/c_13ff41958225c54370fb2129f94080bd5062182e58d1fbd32b3f59c26ae4b98a%40group.calendar.google.com/public/basic.ics) or [sync calendar](https://calendar.google.com/calendar/ical/c_b6b5db3d0b0633341cb29ba9bd88032209e30c2650aebc9299c05161533a9faa%40group.calendar.google.com/public/basic.ics) link and [add it to your calendar app by URL](../../community/index.md#calendar). Each event has the Google Meet link.

### Our AI Policy

We've [updated our AI policy](https://github.com/ponylang/ponyc/blob/main/CONTRIBUTING.md#ai-assisted-contributions). You no longer have to use the skills in [ponylang/llm-skills](https://github.com/ponylang/llm-skills). The general idea is "we don't care how you do it, we care about the quality". We do ask that you tell us if you used AI when you open a PR.

We've stripped the repo down to the skills you can use to teach your agents about Pony and a bit about things like how we do READMEs, release notes and the changelog. The next time you update, the installer will remove its copies of the retired skills. If you used any of those, you can still [grab yourself copies](https://github.com/ponylang/llm-skills/tree/1a159931f09264133fe2bbd056219ec3e4808283) from the repo history.

### Debian 13

We're [building ponyc for Debian 13](https://github.com/ponylang/ponyc/pull/7312) on x86-64 and arm64. If you install [ponylang/ponyup](https://github.com/ponylang/ponyup) 0.17.1 on either, the installer sets Debian 13 as your default platform. We'll keep building for Debian 13 until two newer Debian releases are out.

### ponylang/github_rest_api 0.16.0

If you use [ponylang/github_rest_api](https://github.com/ponylang/github_rest_api), please upgrade. We now verify GitHub's TLS certificate by default. We used to do that only on Windows. There are a fair number of breaking changes, so you'll want to have the [release notes](https://github.com/ponylang/github_rest_api/releases/tag/0.16.0) handy.

### Pony Development Sync - December 9

The [recording](https://vimeo.com/1254092615) is available.

AI overview of an AI overview of an AI overview:

We started with Sean's HTML prototype for putting the tutorial and Pony Patterns on the main Pony website. Joe suggested putting some Pony code where you'd see it without having to scroll. But what code? Hello World will show you what an actor looks like. We talked about showing actors sending messages to one another to solve a problem so you could see why you'd want to use them.

How do you end up with a type error involving `None` when you haven't written `None` anywhere in your program? One way is to leave the `else` off an `if`. In Pony, you get an implicit `else None`. We decided to leave that alone for now. Joe suggested we have the compiler tell you where the `None` came from.

Sean proposed the changes to our AI policy and [ponylang/llm-skills](https://github.com/ponylang/llm-skills) that we made later in the week. If you've used an agent to find a bug, we'd be quite happy to get a well-researched issue from you and do the fix ourselves.

By the time a class finalizer runs, the garbage collector may already have collected an object one of the fields refers to. We agreed to restrict which fields you can access from the finalizer. You still need to be able to use a pointer to free a foreign resource. We can make that change without waiting for the work on how we trace `tag` references.

## Releases

- [ponylang/ponyup 0.17.1](https://github.com/ponylang/ponyup/releases/tag/0.17.1)
- [ponylang/github_rest_api 0.16.0](https://github.com/ponylang/github_rest_api/releases/tag/0.16.0)

---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony, check out [our website](https://ponylang.io) or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang-website/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
