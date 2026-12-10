# LLM Skills

[ponylang/llm-skills](https://github.com/ponylang/llm-skills) is a collection of skills for working with Pony in LLM coding harnesses. Each skill is a self-contained reference that your LLM loads on demand during coding sessions. Some skills provide Pony-specific knowledge (language reference, testing patterns). Others provide language-agnostic methodology (code review, debugging protocols, software design). All skills use a `pony-` prefix as an org namespace to avoid collisions with skills from other sources — the prefix is about where they come from, not what languages they apply to.

The skills require a harness that supports sub-agents. They're tested with [Claude Code](https://docs.anthropic.com/en/docs/claude-code) and compatible with [OpenAI Codex](https://developers.openai.com/codex), which loads the same `SKILL.md` format. If your harness supports sub-agents and can load skill files, the skills themselves are harness-agnostic.

If you're just getting started, load `pony-skills`. It's a routing index — it points you to the right skill for the task at hand, so it's the single trigger that covers all the others. For Pony coding sessions, `pony-ref` is the one to load every time. The rest are available when you need them.

## Installation

Clone the repo and run the installer to copy the skills into each harness it detects.

```bash
git clone https://github.com/ponylang/llm-skills.git
cd llm-skills
python install.py
```

Claude Code's copies go in `~/.claude/skills/` and Codex's in `~/.agents/skills/`. To select harnesses yourself, pass `--claude`, `--codex`, or both. Add `--dry-run` to preview an install, update, or uninstall. See the [installer README](https://github.com/ponylang/llm-skills#installation) for system requirements and how the installer tracks the files it can update and remove.

Start a new session and the skills are available.

### Updating

Run these commands from your clone. If you used the old symlink installer, use the clone you originally installed from so the installer can replace its links. If you passed harness flags when installing, pass the same flags again.

```bash
git pull
python install.py
```

During migration, the installer removes [matching skill links](https://github.com/ponylang/llm-skills#migrating-from-a-symlink-install) and copies the Git-tracked skill files into your harness. Any untracked files you used through those links stay in the clone.

Make any skill edits in your clone. The next install overwrites edits to the installed copies.

### Uninstalling

Run this command from your clone. To uninstall from just one harness, add `--claude` or `--codex`.

```bash
python install.py --uninstall
```

The installer removes its copies and any matching skill links to that clone. It leaves your clone and any files you added alongside the installed copies in place.

## Skills

This guide covers selected skills from the [full list in the repository](https://github.com/ponylang/llm-skills#skills).

### Routing

#### pony-skills

A routing index for the other skills. Load it — or reference it from a project's `CLAUDE.md` or `AGENTS.md` — and it tells you which `pony-` skill to load for each task. It's the single-trigger alternative to wiring up every skill's trigger by hand, and a good place to start.

### Pony Language

#### pony-ref

The Pony language reference. Covers the capabilities table, subtyping rules, viewpoint adaptation, common gotchas, property-based testing patterns, and standard library pitfalls. Behind the quick reference, deeper documents are available for the LLM to read on demand: Pony research papers in PDF form, type-system and runtime/GC synopses distilled from them, and snapshots of the tutorial, patterns cookbook, and main website.

The reference documentation updates nightly from the Pony website and tutorial. Follow the [update steps](llm-skills.md#updating) to get the latest copy.

### Project Conventions

#### pony-examples-readme

Conventions for writing `examples/README.md` files in ponylang projects. Structure, description format, ordering, what to omit.

#### pony-library-readme

Conventions for writing Pony library project READMEs. Required sections, optional sections, what ponylang library READMEs deliberately omit.

#### pony-release-notes

How to write release notes and manage CHANGELOG entries in ponylang projects. Writing style, mechanics, changelog labels, and workflows. Assumes the target repo uses [changelog-bot-action](https://github.com/ponylang/changelog-bot-action) and [release-notes-bot-action](https://github.com/ponylang/release-notes-bot-action).

### Development Workflow

For design and review work, your assistant chooses full or lightweight mode based on the scope of the task. You can ask for full mode if you want a closer look.

#### pony-software-design

Use this when you're deciding how an API or subsystem should work. Agents explore different designs independently. Your assistant combines their ideas into one proposal for a separate group to evaluate. Full mode is useful when you're defining a new API. Lightweight mode fits a smaller decision, like adding a method that follows an existing pattern.

#### pony-code-review

Reviewers examine a code change independently. You get a single report with their findings. Full mode fits a change that crosses subsystem boundaries, where a fix in one place can affect callers elsewhere. Lightweight mode fits a local change, like extracting a helper function.

When your assistant reviews code or documentation as part of preparing a pull request, full mode repeats the review after fixes. Lightweight mode takes a single pass. If you ask for a standalone review of a pull request, branch, or local changes, you get one pass in either mode.

#### pony-docs-review

Use this for documentation-only changes. Reviewers check the text against the source and look for steps a reader would need to supply on their own. A new tutorial section warrants full mode. Correcting a factual error on one page fits lightweight mode. Both modes follow the same review process as [pony-code-review](llm-skills.md#pony-code-review).

#### pony-test-design

One group of agents plans tests for your code. Another checks which bugs in your code would make the proposed tests fail and which would still let them pass. Full mode helps when you need to compare ways to test a complex feature. Lightweight mode fits a regression test for a known bug.

#### pony-pbt-patterns

Property-based and generative testing patterns, built on one idea: chance is not coverage, so a generator has to bias toward where bugs live. Covers biasing toward important values, swarm testing (varying which operations are enabled so emergent state reaches the extremes), the valid/invalid/mixed boundary triad, compositional generators, and multi-angle oracles. Maps directly onto PonyTest's property-based testing support.

#### pony-debug

Structured debugging protocol with checkpoints. Provides an OODA-loop investigation process: characterize the failure, gather context, build a minimal reproduction, then iterate through hypothesis/experiment/observe cycles. Load it before forming any hypothesis about the cause.

### Infrastructure

These skills are internal plumbing used by the ensemble skills above. You don't invoke them directly.

#### pony-ensemble

The mechanical process for producing higher-confidence outputs through decorrelated reasoning paths. Multiple agents work the same problem with different attention focuses, then a synthesizer integrates their outputs.

#### pony-synthesize

Fixed instructions for the ensemble synthesizer — integrates multiple agent outputs into a single result. Infrastructure loaded by `pony-ensemble` during the synthesis step.

## Using Skills

### Manual invocation

Load a skill on demand when you need it for the current task but don't want it loaded every session. In Claude Code, type the skill name as a slash command:

```text
/pony-ref
```

In Codex, skills load automatically based on their description, or you can name one explicitly with `$pony-ref`. Either way, the LLM loads the skill's reference material into context.

### CLAUDE.md and AGENTS.md triggers

Claude Code reads `CLAUDE.md` files at the start of every session — one global (`~/.claude/CLAUDE.md`) and one per project; Codex reads `AGENTS.md` the same way. You can add instructions to these files that tell the LLM when to load skills automatically. Each trigger is a sentence or two describing the condition and the action.

The simplest setup is a single trigger that loads `pony-skills`, the routing index, which then points to whatever the task needs:

```markdown
**Load `pony-skills` at the start of Pony work**: At the start of work in a
Pony project, load the `pony-skills` skill — a routing index that tells you
which `pony-` skill to load for each task.
```

Prefer to wire up skills individually? For example, to load the language reference at the start of every Pony coding session:

```markdown
**Load `pony-ref` proactively when working on Pony code**: At the start of
any conversation where the working directory is a Pony project (contains
`corral.json` or `*.pony` files), load `pony-ref` before doing any work.
Also load it mid-conversation when hitting capabilities, type system, runtime,
or testing questions.
```

To load the debugging protocol when needed:

```markdown
**Load `pony-debug` when you start debugging**: Before forming any hypothesis
about the cause of a non-trivial issue, load `pony-debug`.
```

To load code review for PRs:

```markdown
**Load `pony-code-review` for code reviews**: When conducting a code review
of a PR, branch, or local changes, load `pony-code-review`.
```

The trigger text is natural language. Write it so the LLM can match the condition to the current situation. The [ponylang/llm-skills README](https://github.com/ponylang/llm-skills#suggested-triggers) has suggested triggers for every skill.
