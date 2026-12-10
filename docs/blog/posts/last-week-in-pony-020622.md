---
draft: false
authors:
  - seantallen
description: "Pony 0.47.0 is out with a breaking change that disallows private methods on interfaces, and several libraries released updates to match. Three new RFCs were opened."
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - February 6, 2022"
slug: "last-week-in-pony---february-6-2022"
date: 2022-02-06T14:16:45-05:00
---

It was a busy week in Pony. Pony 0.47.0 was released including a breaking change "Don't allow interfaces to have private methods". The change resulted in a number of library needed releases to work after the change.

It was also a busy week with RFCS. 3 new RFCs were opened, 1 was implemented, and [another](https://github.com/ponylang/rfcs/pull/193) has had continued discussion.

<!-- more -->

## Items of note

- Sean T. Allen held his second weekly "office hours" meeting. It was another good week of discussing many things Pony including what needs to be done to the ["Change FFI to be disallowed by default" RFC](https://github.com/ponylang/rfcs/pull/195) to get it ready for review. Got Pony related questions or conversation? Join Sean every Friday at 15:00 Eastern US on [Zoom](https://us02web.zoom.us/j/77752669310?pwd=bSSyWWTduqMRfdvEpEBo9DICCDjxWA.1).
- Audio from the [February 1st](https://vimeo.com/916936483) Pony development sync is available.

## Releases

- [Pony 0.47.0](https://github.com/ponylang/ponyc/releases/tag/0.47.0)
- [ponylang/library-documentation-action 0.3.0](https://github.com/ponylang/library-documentation-action/releases/tag/0.3.0)
- [ponylang/http 0.5.0](https://github.com/ponylang/http/releases/tag/0.5.0)
- [ponylang/reactive_streams 0.2.0](https://github.com/ponylang/reactive_streams/releases/tag/0.2.0)
- [ponylang/regex 1.1.3](https://github.com/ponylang/regex/releases/tag/1.1.3)
- [seantallen-org/lori 0.2.0](https://github.com/seantallen-org/lori/releases/tag/0.2.0)
- [ponylang/http_server](https://github.com/ponylang/http_server/releases/tag/0.4.0)

## RFCs

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!

### New RFCs

- [Change the standard library pattern for object capabilities](https://github.com/ponylang/rfcs/pull/196)
- [Add ponycheck to the standard library](https://github.com/ponylang/rfcs/pull/197)
- [Remove logger package from standard library](https://github.com/ponylang/rfcs/pull/198)

### Implemented

- [Expose runtime scheduler info](https://github.com/ponylang/rfcs/pull/194)

---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony check out [our website](https://ponylang.io), our Twitter account [@ponylang](https://twitter.com/ponylang), or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang.github.io/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!
