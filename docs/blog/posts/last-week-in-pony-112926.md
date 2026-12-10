---
draft: false
authors:
  - seantallen
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - November 29, 2026"
slug: "last-week-in-pony---november-29-2026"
date: 2026-11-29T07:00:00-04:00
---

So, here is how it is. Back in April we hit a situation with Cloudsmith where we used up all our free for open source bandwidth allowances. There was just too much downloading of Pony stuff from them. And then it got cut off and everything just kind of stopped. In response, I got all old releases up on GitHub releases and all nightlies started getting stored as ORAS assets in GitHub Container Registry.

<!-- more -->

After talking with Cloudsmith, they upped our limit and said "we will make sure this doesn't happen again" and "we will have internal conversations about the level we can support for something like this". I was wary but went with the "we will make sure this doesn't happen again" even though I said "I don't see how it won't eventually, it just takes someone getting pissed off at us to download in a loop until our allotment is gone". But hey, it was nice because there was no login needed so it made `ponyup` easier to use.

Anyway, Wednesday — right before Thanksgiving, the [shit hit the fan](https://www.youtube.com/watch?v=68LAbJtd4uk). I got a warning that we were at 75% usage only 2 weeks into our month. Then within a couple of hours I got more emails for other thresholds being breached until we were throttled.

I had already set up plans for how to switch over to GitHub as our primary hosting. That made it much easier to use some of my "free OpenAI for 6 months" allotment to quickly get us over to GitHub. As of `ponyup` version 0.17.0 which was released Wednesday (I'm writing this intro right after it was released), we default to GitHub and you can fall back to Cloudsmith. There's documentation for how to [use your GitHub login](https://github.com/ponylang/ponyup#use-your-github-login-for-release-lookups) to avoid getting rate limited. Most folks won't but clearly, some folks will. You can also choose to use Cloudsmith as you previously did (for at least a bit).

When we start up development sync again this coming week, I'll discuss with other attendees if we just drop Cloudsmith. If you got caught up in the disruption, sorry. Anyway, on with the rest of the news.

## Intrabehavioral Garbage Collection

Pony now garbage collects while behaviors are running. This can allow for less overall memory usage. If you cross the GC threshold during the behavior, we'll stop and collect memory if you are at a "valid collection point". In some example programs I tried it out on, I saw changes like a peak 6 gigs of memory becoming a peak of 1.5 gigs.

This is tricky, fiddly runtime code so while I think I got everything correct and the stress tests will grind on it, bugs are possible. If you see anything odd, or lord forbid, get a GC related crash, please let me know via [the issue tracker](https://github.com/ponylang/ponyc/issues) as soon as possible.

## Items of Note

### Bug Squashing

I got a little detoured from my plan for what I was going to be working on. In the process of pulling on a string of reducing memory usage while compiling, I found a mess of bugs related to embedding fields & garbage collection and another mess of 'em related to traits & default methods. The last several days have been digging deep into the runtime and the compiler to land principled fixes that should hopefully take care of the bugs.

In the process of that bug squashing, I have found a decent number of "other bugs" that I'll be landing fixes for as well. Once all that is in place, I will get back to mutation testing and adding more test coverage and uncovering more bugs in the various ponylang organization code and also "breaking the world" by redoing the Pony package system.

And ya, I know, I know, I've been talking about that "breaking the world" for the last two to three months, but honest, I am going to get there.

## Releases

- [ponylang/ponyup 0.17.0](https://github.com/ponylang/ponyup/releases/tag/0.17.0)

---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony, check out [our website](https://ponylang.io) or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang-website/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
