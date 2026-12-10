---
authors:
  - seantallen
categories:
- Last Week in Pony
date: 2017-06-11T00:00:01-04:00
description: "The Pony standard library has an official style guide. Custom serialisation (RFC 21) and a persistent vector type have been merged to main."
draft: false
title: Last Week in Pony - June 11, 2017
slug: "last-week-in-pony---june-11-2017"
---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony check out [our website](https://ponylang.io), our Twitter account [@ponylang](https://twitter.com/ponylang), or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang.github.io/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
<!-- more -->

## Items of note

- Style Guide! We finally have [an official style guide for the Pony standard library](https://github.com/ponylang/ponyc/blob/main/STYLE_GUIDE.md). No longer will contributors have to examine the existing code to try and figure out "what is acceptable" formatting. Big props to Theo Butler for driving the style guide to completion *AND* updating the standard library to match.

- [RFC #21](https://github.com/ponylang/rfcs/blob/main/text/0021-custom-serialization.md) "Add support for custom serialisation" [has been merged to main](https://github.com/ponylang/ponyc/pull/1839). Thank you, Andrew Turley, for this awesome addition to Pony. The [motivation section of the RFC](https://github.com/ponylang/rfcs/blob/main/text/0021-custom-serialization.md#motivation) contains an overview of how this will be a boon to people working with non-Pony code from within Pony.

- The final portion of [RFC #42](https://github.com/ponylang/rfcs/blob/main/text/0042-more-persistent-collections.md) [was merged to main](https://github.com/ponylang/ponyc/pull/1949). The PR adds a persistent vector type to the standard library. Thank you, Theo Butler, for proposing and implementing this latest addition to our persistent data types.

- Audio from the Pony development sync from June 7, 2017, is [now available for your listening pleasure](https://vimeo.com/915143239). I'd love to tell you what topics we discussed, but I forgot to write it down. I had a long week, and chances of my remembering without listening are slim. O, and listening, not happening. Whatever we discussed, I'm sure its enthralling (as per usual). Enjoy!

## RFCs

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!
