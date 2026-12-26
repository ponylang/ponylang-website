# ponyc CI Tiers

ponyc organizes its CI into three tiers to balance fast feedback against comprehensive coverage. Tier 1 and Tier 2 test platforms we ship release binaries for. Tier 1 runs on pull requests for fast feedback. Tier 2 runs on a schedule and tests more of them. Tier 3 tests platforms we don't ship release binaries for. This page also covers three scheduled workflows outside the tier system: the daily checks, the weekly checks, and the release-mode checks. For every scheduled ponyc workflow, see [Scheduled Jobs](scheduled-jobs.md).

## Tier 1

Tier 1 is our PR CI. Its jobs run on non-draft PRs. A PR must pass all Tier 1 jobs before merging.

- x86-64 Linux glibc (Ubuntu 26.04)

Tier 1 runs only the test suites that a PR's changed files can affect. A PR that changes only Markdown files starts no Tier 1 jobs. Tier 1 has four suites:

- ponyc itself. This suite also builds the runtime with GCC for i386.
- The `pony_compiler` library.
- The tools, such as `pony-doc`, `pony-lint`, and `pony-lsp`.
- The SSL backends. This suite tests the standard library's `net` and `crypto` packages against several LibreSSL and OpenSSL versions.

Tier 1 doesn't test macOS, Windows, musl, or arm64 Linux. Tier 2 does.

Tier 1 jobs are defined in the [pr](https://github.com/ponylang/ponyc/blob/main/.github/workflows/pr.yml) workflow.

## Tier 2

Tier 2 tests more of the platforms we ship release binaries for. Its jobs run on a daily schedule (1 AM UTC) rather than on every PR, gated on whether there were commits in the last 24 hours.

- x86-64 Windows
- arm64 Windows
- x86-64 macOS
- arm64 macOS
- x86-64 Linux musl (Alpine 3.23 and 3.24)
- x86-64 Linux glibc (Debian 13)
- arm64 Linux glibc (Ubuntu 26.04 and Debian 13)
- arm64 Linux musl (Alpine 3.23 and 3.24)

Tier 2 runs two jobs at a time, so a full run takes several hours. The Windows jobs run first.

Tier 2 jobs are defined in the [ponyc-tier2](https://github.com/ponylang/ponyc/blob/main/.github/workflows/ponyc-tier2.yml) workflow. They can also be triggered manually via workflow dispatch with a `ref` input to test a specific branch, tag, or SHA on demand.

## Tier 3

Tier 3 tests platforms we don't ship release binaries for. Its jobs run on a three-day-a-week schedule (Monday, Wednesday, and Friday at 2 AM UTC), gated on whether there were commits in the last 3 days.

- i386 Linux musl (Alpine)
- x86-64 Linux glibc (Fedora 45, rpm)
- x86-64 Linux with Nix (`x86-64 NixOS` job)
- `riscv64` Linux (cross-compiled)
- x86-64 FreeBSD 15.1
- x86-64 OpenBSD 7.9
- x86-64 DragonFly BSD 6.4.2

The BSD platforms and i386 Linux run in QEMU-based virtual machines. Fedora runs in a Docker container. The cross-compiled `riscv64` target runs in a Docker container under qemu-user emulation. The NixOS job installs Nix on the Ubuntu GitHub runner and builds ponyc with Nix. Like Tier 2, Tier 3 runs two jobs at a time.

Tier 3 jobs are defined in the [ponyc-tier3](https://github.com/ponylang/ponyc/blob/main/.github/workflows/ponyc-tier3.yml) workflow. They can also be triggered manually via workflow dispatch with a `ref` input to test a specific branch, tag, or SHA on demand.

## Daily Checks

Daily checks are for tests that give the same result on every platform and take too long to run on every PR. They run on one platform, x86-64 Linux glibc, on a daily schedule (5 AM UTC), gated on whether there were commits in the last 24 hours.

- `inherit-programs`, a suite of test programs for methods that a type inherits from a trait or an interface

Daily checks are defined in the [ponyc-daily-checks](https://github.com/ponylang/ponyc/blob/main/.github/workflows/ponyc-daily-checks.yml) workflow. They can also be triggered manually via workflow dispatch with a `ref` input to test a specific branch, tag, or SHA on demand.

## Weekly Checks

Weekly checks build and test configurations that normal builds don't use. They're valuable for catching breakage in code paths that don't get exercised during normal builds, but they rarely surface issues beyond confirming that nothing has been broken. They run on a weekly schedule (Thursday 3 AM UTC), gated on whether there were commits in the last 7 days.

- [`PONY_USES`](../compiler/building-ponyc-from-source.md#instrumentation) option variants on Linux (`pool_memalign`, `runtimestats`)
- Coverage builds with Clang and GCC
- Determinism smoke test for systematic testing
- ThinLTO smoke tests
- Release build with assertions enabled
- Full i386 Linux musl build of ponyc with GCC (Tier 1 builds only the runtime)
- Sanitizers on Linux (address, undefined behavior, and thread sanitizer)
- macOS sanitizer smoke tests (arm64 and x86-64)

Weekly checks are defined in the [ponyc-weekly-checks](https://github.com/ponylang/ponyc/blob/main/.github/workflows/ponyc-weekly-checks.yml) workflow. They can also be triggered manually via workflow dispatch with a `ref` input to test a specific branch, tag, or SHA on demand.

## Release-Mode Checks

Tier 1 and Tier 2 test only debug builds. Some bugs show up only in a release build, so the release-mode checks test release builds on most of the platforms we ship release binaries for. They run three days a week (Tuesday, Thursday, and Saturday at 2 AM UTC), between the Tier 3 days, gated on whether there were commits in the last 3 days.

- x86-64 Windows
- arm64 Windows
- x86-64 macOS
- arm64 macOS
- x86-64 Linux musl (Alpine 3.23 and 3.24)
- x86-64 Linux glibc (Ubuntu 26.04)
- arm64 Linux glibc (Ubuntu 26.04)
- arm64 Linux musl (Alpine 3.23 and 3.24)

Release-mode checks are defined in the [ponyc-release-mode-checks](https://github.com/ponylang/ponyc/blob/main/.github/workflows/ponyc-release-mode-checks.yml) workflow. They can also be triggered manually via workflow dispatch with a `ref` input to test a specific branch, tag, or SHA on demand.
