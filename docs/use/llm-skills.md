# LLM Skills

[ponylang/llm-skills](https://github.com/ponylang/llm-skills) is a collection of skills for working with Pony in LLM coding harnesses. Each skill is a self-contained reference that your LLM loads on demand during coding sessions. The skills cover the Pony language, build and test conventions, and ponylang repository conventions. All skills use a `pony-` prefix as an org namespace to avoid collisions with skills from other sources.

The skills are tested with [Claude Code](https://docs.anthropic.com/en/docs/claude-code) and the [Google Antigravity CLI](https://antigravity.google), and compatible with [OpenAI Codex](https://developers.openai.com/codex), which loads the same `SKILL.md` format. Any LLM coding harness that can load `SKILL.md` files can use them.

If you're just getting started, load `pony-skills`. It's a routing index that lists which `pony-*` skill to load for each task, so one [trigger instruction](llm-skills.md#claudemd-and-agentsmd-triggers) in `CLAUDE.md` or `AGENTS.md` covers the rest. For Pony coding sessions, `pony-ref` is the one to load every time. The rest are available when you need them.

## Installation

Clone the repo and run the installer to copy the skills into each harness it detects.

```bash
git clone https://github.com/ponylang/llm-skills.git
cd llm-skills
python install.py
```

Claude Code's copies go in `~/.claude/skills/`. Codex and the Antigravity CLI share one set of copies in `~/.agents/skills/`. To select harnesses yourself, pass any combination of `--claude`, `--codex`, and `--antigravity`. Add `--dry-run` to preview an install, update, or uninstall. See the [installer README](https://github.com/ponylang/llm-skills#installation) for system requirements and how the installer tracks the files it can update and remove.

Start a new session and the skills are available.

### Updating

Run these commands from your clone. If you used the old symlink installer, use the clone you originally installed from so the installer can replace its links. If you passed harness flags when installing, pass the same flags again.

```bash
git pull
python install.py
```

The installer refreshes its copies and removes files it previously installed that are no longer in the clone. Any files you added alongside the installed copies stay in place.

When migrating from the old symlink installer, the installer removes [matching skill links](https://github.com/ponylang/llm-skills#migrating-from-a-symlink-install) and copies the Git-tracked skill files into your harness. Any untracked files you used through those links stay in the clone.

Make any skill edits in your clone. The next install overwrites edits to the installed copies.

### Uninstalling

Run this command from your clone. To uninstall from just one harness, add its flag. Codex and the Antigravity CLI share their copies, so uninstalling from either one removes the skills from both.

```bash
python install.py --uninstall
```

The installer removes its copies and any matching skill links to that clone. It leaves your clone and any files you added alongside the installed copies in place.

## Skills

This section summarizes all five skills in the [repository](https://github.com/ponylang/llm-skills#skills).

### Routing

#### pony-skills

A routing index for the other skills, along with build instructions (`references/build.md`) for `ponyc` CMake presets, `make`, and Corral dependency cleanup. Load `pony-skills` (or reference it from a project's `CLAUDE.md` or `AGENTS.md`) to see which `pony-*` skill applies to each task. It's the single-trigger alternative to wiring up each skill's trigger by hand, and a good place to start.

### Pony Language

#### pony-ref

The Pony language reference. Covers the reference capabilities table, subtyping rules, key patterns (`consume`, `recover`, destructive reads), common gotchas, integer arithmetic modes, property-based testing in `pony_test`, standard library pitfalls, panic primitives, compiler flags, and [`pony-agent-server`](pony-agent-server.md). Alongside the main reference, deeper documents are available for the LLM to read on demand: Pony test conventions (`references/tests.md`), type-system and runtime/GC synopses, all nine Pony research papers in PDF form, and snapshots of the tutorial, patterns cookbook, and main website.

These snapshots are updated nightly in the repository. Follow the [update steps](llm-skills.md#updating) to get the latest copy.

### Project Conventions

#### pony-examples-readme

Conventions for keeping example programs and `examples/README.md` current in ponylang projects when adding or changing a public API. Covers structure, description format, ordering, and what to omit.

#### pony-library-readme

Conventions for writing Pony library project READMEs. Covers required sections, optional sections, and sections to omit from ponylang library READMEs.

#### pony-release-notes

Conventions for writing release notes and managing CHANGELOG entries in ponylang projects. Covers eligibility, writing style, `.release-notes/` mechanics, changelog labels, and single- vs. multi-type PR workflows.

## Using Skills

### Manual invocation

Load a skill on demand when you need it for the current task but don't want it loaded every session. In Claude Code, type the skill name as a slash command:

```text
/pony-ref
```

In Codex, skills load automatically based on their description, or you can name one explicitly with `$pony-ref`. In the Antigravity CLI, skills load automatically based on their description, or you can pick one from the `/` menu. Either way, the LLM loads the skill's reference material into context.

### CLAUDE.md and AGENTS.md triggers

Claude Code reads `CLAUDE.md` files at the start of every session — one global (`~/.claude/CLAUDE.md`) and one per project; Codex reads `AGENTS.md` the same way. The Antigravity CLI reads a global `~/.gemini/AGENTS.md` and the `AGENTS.md` files in a project. You can add instructions to these files that tell the LLM when to load skills automatically. Each trigger is a sentence or two describing the condition and the action.

The simplest setup is a single trigger that loads `pony-skills`, the routing index, which lists the right skill for each task:

```markdown
**Load `pony-skills` at the start of Pony work**: At the start of work in a
Pony project, load the `pony-skills` skill — a routing index that lists which
`pony-*` skill to load for each task.
```

Prefer to wire up skills individually? For example, to load the language reference when working on Pony code:

```markdown
**Load `pony-ref` proactively when working on Pony code**: Load it before
writing, changing, reviewing, or documenting Pony code, and for questions about
the language, runtime, testing, stdlib, or performance.
```

Or, if you aren't loading `pony-skills`, point your LLM at Pony build and Corral dependency instructions:

```markdown
**Read the Pony build instructions for builds and dependency changes**: When
building a Pony project, changing its build or dependencies, or diagnosing
stale Corral dependencies, read `references/build.md` in the installed
`pony-skills` skill.
```

The trigger text is natural language. Write it so the LLM can match the condition to the current situation. The [ponylang/llm-skills README](https://github.com/ponylang/llm-skills#suggested-triggers) has suggested triggers for every skill.
