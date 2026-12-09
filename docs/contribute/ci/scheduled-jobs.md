# Scheduled CI Jobs

Across a variety of repositories, we have a number of scheduled CI jobs. This document is an attempt to give a broad overview of what exists and when they run. Please note, this list is not guaranteed to be up-to-date and you should check various repos for final confirmation.

The scheduled jobs list was last updated December 9, 2026.

The times are when each job is due to start. GitHub often starts scheduled jobs late, sometimes by many hours. For that reason, the nightly builds don't use GitHub's scheduler. An external scheduler starts them with a workflow dispatch.

For what ponyc's tiered workflows test, see [ponyc CI Tiers](ponyc-ci-tiers.md).

<!-- markdownlint-disable -->

| Job | Time (UTC) | Repo |
| --- | --- | --- |
| changelog-tool: nightly build | 01:15 | [ponylang/changelog-tool](https://github.com/ponylang/changelog-tool) |
| cloudsmith-uploader: nightly build | 01:15 | [ponylang/cloudsmith-uploader](https://github.com/ponylang/cloudsmith-uploader) |
| corral: nightly build | 01:15 | [ponylang/corral](https://github.com/ponylang/corral) |
| llm-skills: refresh website content | 06:15 | [ponylang/llm-skills](https://github.com/ponylang/llm-skills) |
| pony-patterns: verify site builds (disabled by GitHub for inactivity) | 02:00 | [ponylang/pony-patterns](https://github.com/ponylang/pony-patterns) |
| pony-playground: daily smoke test | 12:00 | [ponylang/pony-playground](https://github.com/ponylang/pony-playground) |
| pony-tutorial: verify site builds | 02:00 | [ponylang/pony-tutorial](https://github.com/ponylang/pony-tutorial) |
| ponyc: stress test (macOS UDP swarm) | 00:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: Tier 2 CI | 01:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: nightly build | 01:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: Release-Mode Checks | 02:00 Tue/Thu/Sat | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: Tier 3 CI | 02:00 Mon/Wed/Fri | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Windows generative, normal) | 02:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: Nix package | 03:00 Sun | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: Weekly Checks | 03:00 Thu | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc UDP swarm) | 03:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: prune branch libs cache | 04:37 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: build examples and benchmarks | 05:00 Sat | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc TCP swarm) | 06:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: verify nightly image freshness | 06:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (macOS generative, systematic) | 08:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (macOS TCP swarm) | 09:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Windows UDP swarm) | 10:30 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Windows generative, systematic) | 11:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: rolling releases (Arch and Tumbleweed) | 12:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc TCP swarm) | 12:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc generative, systematic) | 14:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (macOS TCP swarm) | 15:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Windows TCP swarm) | 16:30 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc UDP swarm) | 18:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (Linux glibc generative, normal) | 18:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (macOS UDP swarm) | 21:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponyc: stress test (macOS generative, normal) | 22:00 | [ponylang/ponyc](https://github.com/ponylang/ponyc) |
| ponylang-website: verify site builds | 02:00 | [ponylang/ponylang-website](https://github.com/ponylang/ponylang-website) |
| ponyup: Tier 2 CI | 01:00 | [ponylang/ponyup](https://github.com/ponylang/ponyup) |
| ponyup: nightly build | 01:15 | [ponylang/ponyup](https://github.com/ponylang/ponyup) |

<!-- markdownlint-restore -->
