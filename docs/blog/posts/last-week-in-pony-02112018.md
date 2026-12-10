---
draft: false
authors:
  - mwahl
description: "epiceric/pony-mqtt, an MQTT client for Pony, is announced. The RFC to remove case functions is implemented and goes out with the next ponyc release."
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - February 11, 2018"
slug: "last-week-in-pony---february-11-2018"
date: 2018-02-11T20:30:00+01:00
---
_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony check out [our website](https://ponylang.io), our Twitter account [@ponylang](https://twitter.com/ponylang), or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang.github.io/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
<!-- more -->

## Items of Note

- [Pony-MQTT](https://github.com/epiceric/pony-mqtt), a notify-based implementation of an MQTT client has been announced on [reddit](https://www.reddit.com/r/ponylang/).

## Pony Development Sync

The Pony developers met on their weekly sync call on Wednesday February 7, 2018. Check out the [recorded audio](https://vimeo.com/915358766).

The next one is scheduled for Wednesday, February 14, 2018 at 03:30 PM (GMT-05:00) America/New York via zoom. We'd love to have you there.

## RFCs

### Pending

- [Remove HTTP server from the standard library](https://github.com/ponylang/rfcs/pull/117).

- [Rename Logger in net/http to HTTPLogger](https://github.com/ponylang/rfcs/pull/116) in order to avoid name clashes in the standard library.

### Active (Waiting for Implementation)

- [Improved Ponybench](https://github.com/ponylang/rfcs/pull/119)

- [Class and Actor field Docstrings](https://github.com/ponylang/rfcs/pull/115) is implemented by [PR 2543](https://github.com/ponylang/ponyc/pull/2543) and is impatiently waiting to be reviewed.

### Implemented

- [Remove existing case functions implementation from Pony](https://github.com/ponylang/rfcs/pull/118) has been implemented by [Ponyc PR #2542](https://github.com/ponylang/ponyc/pull/2542) and [Tutorial PR #271](https://github.com/ponylang/pony-tutorial/pull/271) and will go out with the next Pony release.

Interested in making a change, or keeping up with changes to Pony? Check out the [RFC repo](https://github.com/ponylang/rfcs). Contributors welcome!
