---
draft: false
authors:
  - seantallen
categories:
  - "Last Week in Pony"
title: "Last Week in Pony - December 20, 2026"
slug: "last-week-in-pony---december-20-2026"
description: "I spent a lot of my Pony time this week trying to figure out what happens when you put a bunch of perfectly reasonable type system decisions together."
date: 2026-12-20T07:00:00-04:00
---

Here's how it is.

Almost all of the "Pony time" has gone to the "great bug fixing of late 2026". For those not in the know, a few weeks back, I pointed some agents at the [ponyc](https://github.com/ponylang/ponyc) codebase and they sure did a good job of "find bugs". A number of the bugs were deeply concerning soundness problems in the type system that led to memory safety issues. Several more were runtime issues that led to memory safety issues.

<!-- more -->

In both cases, most of the problems are clustered in a few areas where some number of Pony language features come together. By way of example, a few days back I spent a lot of time looking at an unsoundness that involved the intersection of generics, ephemerality, unions, capabilities, and subtyping.

I started to address the issues by sending in agents to fix individual issues but those would just uncover still more. The number of issues found during this run ballooned as I went along. However, at this point, I have a pretty good idea where the problem areas are. I've been putting together a [poor man's Pony specification](https://github.com/ponylang/ponyc/tree/main/design) with a primary agent and a number of others.

The entire "specification process" has very much been a "2 steps forward, 1 step back" scenario. The ways that all these features can intersect together mean a lot of "I think this is the right decision" and then 4 or 5 steps later, realizing there's a fun unsafe interaction between 3 "this is the right decision" decisions. I'm not surprised by this, but it is frustrating. One way to put it would be "complex things are complex" or as I told Sylvan "this shit is hard".

The nice thing is that I can have agents run down ramifications and it compresses mean time to find a problem greatly. I can easily imagine the amount of ground that has been covered over the last 2 to 3 weeks would have taken me several months full time or if I am being more realistic, up to a year. It is incredibly mentally taxing work even with agents. And I assume that if I was doing it all manually that every step back would be emotionally deflating and slow overall progress. Fortunately for me, agents don't get mentally deflated. Good little agents.

So here's the current situation, I've worked out the "very public" important specification details. I spent a good amount of time with my primary agent working through the "I wonder how these things will combine together" details. During that exhausting start, stop, retreat, and forward work, I developed a rubric for how to make type system and compiler implementation decisions and in the last 24 hours, I gave that rubric to the agents and they are trying to find a combination where everything fits together without soundness problems. They have been cooking and I am hopeful they find a way through the thicket.

The rubric has been nice as the preceding few days were "Sean you need to make this deeply complex decision with little idea how it will combine into weird emergent behaviors" up to 30 times a day. Now, it is down to 2 to 3 decisions that can't be settled by the rubric alone.

So, that's "the situation" part 1. The other part was that some of the soundness problems were also "boring old human" bugs where the compiler's left hand didn't know what the right hand was doing and nasty bugs crept in. So, as part of all this, I have been assigning agents clusters of related bugs and having them develop rewrites of entire sections of the compiler to eliminate entire classes of bugs at once and build in a way that should make it much harder to introduce them in the future. Fortunately, that can build on a lot of work I've already done over the last several months to teach agents my rubric of how to write "not shitty software".

One key portion of that "Sean rubric" is "explicit over implicit". And in that spirit, let me be very explicit about something that has been running through everything I have written: it doesn't matter how hard you try to keep the components of a system simple, the moment you start combining simple things together, you get a complex thing and complex things exhibit very unexpected behavior. It should be a lesson for building software in general. Most of your bugs are going to be at the intersection of various components.

One example from this work, a few years back, changes were made to the Pony compiler to shift to "the [Steed model](../../media/papers/a_prinicipled_design_of_capabilities_in_pony.pdf)". In and of itself the Steed model is solid. It has proofs and the whole 9 yards. Unfortunately, the model is also incomplete. It doesn't model the entire Pony language as it existed at the time it was added to the compiler much less as it is now. And yeah, some of the worst soundness problems exist at the intersection of features from the Steed model and others it pretended didn't exist. In a different Pony paper, the argument was that some of those interactions had no impact on safety. And yet, I spent a lot of time staring at a bug right there.

I was deeply amused when an agent said "Hey Sean, you'll like this, I found a note in one of Paul's papers that says that generics interact just fine with X so they don't need to be modeled" while I was trying to understand how generics and X were interacting to create an unsoundness.

And this isn't just a Pony thing. Years ago, the folks working on Kafka took several well-tested and proven systems, put them together and had a really nasty bug at the intersection of those systems. Just something to think about while people are going gaga over formal methods and proofs. There are no silver bullets and this shit is hard.

I'm going to leave you with 2 things. The first, an anecdote...

I've been giving Sylvan a play-by-play of the pain including pointing out the different points where totally rational decisions were made in the past that started a path towards an unsoundness. After one of those, the comment came back "I wish I had put in fewer features". Boy howdy, I do feel that. Just keep the general sentiment in mind as you build — with or without agents.

And lastly, all this has been much easier because I've been listening to a lot of great music while doing this and today, I'm going to leave you with one of those songs before we get on with the rest of this week's news: [Smile](https://www.youtube.com/watch?v=dtY57S-dJmw).

## Items of Note

### A Little Holiday Scheduling

We won't be having a Pony Development Sync on December 23 or 30. I won't be at [Office Hours](../../community/office-hours.md) the next 2 weeks, but the Google Meet will be open for anyone who wants to join and chat about Pony.

### Pony Development Sync - December 16

The [recording](https://vimeo.com/1255993468) is available.

I walked everyone through the second draft of the Pony website. On the new landing page, you can try out the sample code in the playground. We'd heard that the tutorial started off with too much theory, so now it starts with Hello World. If you're looking for something in particular, you can narrow your search to docs, tutorials, patterns, or blog posts.

How do you go through an array backwards without first checking if it's empty? I proposed a breaking change to `Range` that would let you choose whether to include each endpoint. For an array of `n` elements, the first example counts up from `0` to `n - 1` and the second counts back down over the same indices. If the array is empty, neither gives you any indices. [ponylang/ponyc#6486](https://github.com/ponylang/ponyc/issues/6486)

```pony
Range[USize](0, n)
Range[USize](n, 0 where start_bound = Exclusive, end_bound = Inclusive)
```

We also talked about what happens when two traits provide different default bodies for the same method. We agreed that swapping the traits on either side of `&` should give the same result. When the defaults conflict, the concrete type must define the method itself. [ponylang/ponyc#6763](https://github.com/ponylang/ponyc/discussions/6763)

## Releases

- [contact-red/odbc 0.2.2](https://github.com/contact-red/odbc/releases/tag/0.2.2)
- [ponylang/valbytes 0.8.1](https://github.com/ponylang/valbytes/releases/tag/0.8.1)
- [ponylang/valbytes 0.8.2](https://github.com/ponylang/valbytes/releases/tag/0.8.2)
- [ponylang/templates 0.6.1](https://github.com/ponylang/templates/releases/tag/0.6.1)

---

_Last Week In Pony_ is a weekly blog post to catch you up on the latest news for the Pony programming language. To learn more about Pony, check out [our website](https://ponylang.io) or our [Zulip community](https://ponylang.zulipchat.com).

Got something you think should be featured? There's a GitHub issue for that! Add a comment to the [open "Last Week in Pony" issue](https://github.com/ponylang/ponylang-website/issues?q=is%3Aissue+is%3Aopen+label%3Alast-week-in-pony).
