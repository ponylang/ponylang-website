---
draft: false
authors:
  - seantallen
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - December 27, 2026"
slug: "last-week-in-pony---december-27-2026"
description: "We turned a corner on the great bug fixing, launched the unified Pony website, and ported the Pony Playground to Pony."
date: 2026-12-27T07:00:00-04:00
---

If you've been reading Last Week in Pony lately then this holiday update is probably going to bore you senseless, so let's get straight to the theme song: you can be entertained by some [Pokey LaFarge](https://www.youtube.com/watch?v=KI6l3BHY79Q) while I bore you with more of the "same old, same old".

<!-- more -->

We've turned a bit of a corner in our great bug crushing, but first a bit of recent history for "not so recent readers".

A few weeks back, I turned some agents loose on the Pony compiler and runtime codebases and said "find bugs". God, they found a lot of bugs. Most of them hiding in the spots where "simple features" come together to create "complicated interactions". A lot of those interactions were "very bad". Code where the compiler messed up and created memory safety issues that Pony exists to get rid of. It was bad. All I can say is, most of them would be kind of hard for the average Pony user to trigger. But, that's a cop out. The fact is, lots of bugs and I've been working on fixing them all.

A key part of the fixing was to categorize all the different types of bugs and cluster them together and then rewrite large portions of the compiler and runtime to address the problems by building up from principles. A lot of the bugs were because features had been layered on the compiler and runtime over time and they didn't account for the emergent interactions.

This past week we hit a bit of a milestone. Almost all the foundational work to redo all those parts of Pony is mostly done. And once we hit that milestone, the bugs are starting to get fixed rapidly and fewer and fewer new bugs are being found. I can't say when the great bug fixing will be done, but there's a light at the end of the tunnel. I'm hoping to be back to "more mundane improvements" by the end of January at the latest. I'm hoping that comes much sooner but I'm traveling for work a lot in January and "Pony time" is going to be in shorter supply than normal — even with all the assistance that agents can provide.

So a final note before I kick this over to the few other things that happened with Pony this week. There's a lot of code that used to compile and no longer does based on all the fixes that have hit main. If some code of yours used to compile and doesn't anymore, let us know. We'll take a look and see if it only compiled because of functionality that was fundamentally unsafe or if it is because we were "overly strict" with how fixes were implemented. I'm not saying we will loosen things if we were "overly strict", but we'd like to hear about it. Some of that "overly strict" is "being more permissive than this greatly increases the chances that a bug could introduce unsoundness".

<!-- cspell:ignore debuggifying -->

Anyway, forward ho and all that and I'll see ya next week with another "great debuggifying update".

## Items of Note

### New Website

Look ma! New website. We've merged the tutorial and Pony Patterns into a single unified website along with the old website content. In the process, we've made a number of improvements — or at least, things we consider improvements. If you notice anything broken, please [open an issue](https://github.com/ponylang/ponylang-website/issues/new) and let us know.

### Pony Playground Ported to Pony

The [Pony Playground](https://playground.ponylang.io/) has been ported to Pony!

## Releases

- [ponylang/mare 0.13.1](https://github.com/ponylang/mare/releases/tag/0.13.1)
- [ponylang/changelog-bot-action 0.3.13](https://github.com/ponylang/changelog-bot-action/releases/tag/0.3.13)
- [ponylang/release-notes-bot-action 0.3.16](https://github.com/ponylang/release-notes-bot-action/releases/tag/0.3.16)

---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony, check out [our website](https://ponylang.io) or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang-website/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
