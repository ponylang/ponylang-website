---
draft: false
authors:
  - jdhorwitz
description: "Pony 0.24.0 has been released with high-priority bug fixes and breaking changes. Andrew Turley is giving Pony tutorials at ICFP and in New York City."
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - July 1, 2018"
slug: "last-week-in-pony---july-1-2018"
date: 2018-07-01T23:46:51-04:00
---

Last week's Pony news, reported this week.

<!-- more -->

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony check out [our website](https://ponylang.io), our Twitter account [@ponylang](https://twitter.com/ponylang), or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang.github.io/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).

## Items of note

- [Pony 0.24.0 has been released!](https://github.com/ponylang/ponyc/releases/tag/0.24.0). Pony 0.24.0 includes high-priority bug fixes. Updating as soon as possible is recommended. The release also contains breaking changes, please refer to the release notes for more details.

- Audio from the [June 20, 2018, Pony Development Sync](https://vimeo.com/915362904) is now available. Check it out!

- Audio from the [June 27, 2018, Pony Development Sync](https://vimeo.com/915363175) is now available. 2 development syncs in this super-sized LWIP!

- Andrew Turley is doing a [Pony tutorial at ICFP](https://icfp18.sigplan.org/event/icfp-2018-tutorials-writing-a-chat-system-in-pony) this year. Come to St. Louis and learn some Pony. It's a wonderful city year round but it is especially lovely in September.

- Can't stop won't stop! Andrew Turley is also doing a [Pony Tutorial](https://ponylang101.splashthat.com/) in the New York City area on July 11th.

## News and Blog Posts

- Brian Otto wrote to the mailing list with some exciting news. Hi Everyone,

> I have been working on a Win32 wrapper over the last couple weeks, and it's far enough along, that I thought I would mention it here.
> There is a lot of boilerplate you need to get working, just to display a window in the Win32 API, and so this code does it all for you. I've got it to a point where you can create basic windows and controls now, and it has an example on how you can do message and event handling (compile with ponyc -d to see the messages). There is an example of drawing to the window using Cairo too (the required DLL is in the winCairo directory), and I got wide character support working as well. So it should be enough for anyone interested in playing around with the API. I'll be wrapping more of it as time goes on.
>
> [https://github.com/BrianOtto/pony-win32](https://github.com/BrianOtto/pony-win32) (ISC License)
>
> Cheers!
> Brian

## RFCs

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!

### Accepted RFCs

- [RFC 57: SSL ALPN](https://github.com/ponylang/rfcs/blob/main/text/0057-ssl-alpn.md)

- [RFC 58: Partial Arithmetic](https://github.com/ponylang/ponyc/issues/2814)

- [RFC 59 "Formal Viewpoint Adaptation"](https://github.com/ponylang/rfcs/blob/main/text/0059-formal-viewpoint-adaptation.md)
