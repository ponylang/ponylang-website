---
draft: false
authors:
  - jdhorwitz
description: "Work starts on a language server for Pony in ponylang/pony-language-server. RFC 58, Partial Arithmetic, is merged to ponyc main for the next release."
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - September 9, 2018"
slug: "last-week-in-pony---september-9-2018"
date: 2018-09-09T22:25:25-04:00
---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony check out [our website](https://ponylang.io), our Twitter account [@ponylang](https://twitter.com/ponylang), or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang.github.io/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).

<!-- more -->

## Items of note

- [Pony Language Server](https://github.com/ponylang/pony-language-server) has been created to implement a Language Server for Pony. This will allow for a rich editing experience when using VSCode (I think other editors and IDEs also have ways to use LSP plugins as well). Think IntelliSense, type info and docs on hover, go to definition, find references, syntax error highlighting, etc. Tools like this are a huge boon to newcomers to the language, and having this could really help with adoption.

- I'll be working on this to start - I have extensive experience with JavaScript and Typescript so I am a great fit to start work on the Client side of the project. But I need help with the server side, so please reach out to me (anthony.bullard@gmail.com) or @SeanTAllen if you are interested.

## RFCs

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!

### Approved RFCs

- [RFC #58](https://github.com/ponylang/rfcs/blob/main/text/0058-partial-arithmetic.md) aka "Partial Arithmetic" [has been merged to main](https://github.com/ponylang/ponyc/pull/2865) and will be in the next Pony release. That release is currently on hold as @mfelsche is still working on tutorial and documentation updates related to RFC #58.
