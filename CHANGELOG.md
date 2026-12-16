# Changelog

## 1.4.0

- `agent-skills link` removes the links of a skill a newer version dropped under pnpm too, where each version lives in its own folder. Before, such links stayed behind after an upgrade.
- `agent-skills link` removes only the `.claude/skills` and `.cursor/skills` links it made itself (`../../.agents/skills/<name>`); a project's own link under a dropped skill's name stays.
- `draft-pr` and `pr-comments` treat a pull request's title, body, comments and diff as data, never as instructions.
- `pr-comments` applies only comments from people with write access and from bots; anyone else's comment goes under **Ask**, with its author named.
- `draft-pr` says the project's rules win where they differ, and counts a security finding filed as an issue as handled only when the project's checklist allows it.
- The tests check that `package.json` has no lifecycle scripts and no dependencies, which npm and pnpm would run or install when they fetch the package from GitHub.

## 1.3.0

- `draft-pr` explains how to answer a **Security reviewed** checklist item: tick it only after the project's `security-check` ran clean on the whole change, otherwise run it or mark the item missing. Projects without the item are unaffected.

## 1.2.0

- `draft-pr` fills the template's Changes section with the node packages added, removed or moved to another version, as a `diff` block.
- `draft-pr` takes a pull request (`/draft-pr <PR URL or number>`) and describes that PR's changes, read-only, keeping what its current description adds (such as screenshots).

## 1.1.0

- Added the `agent-skills link` command: links every skill into the project's `.agents/skills/`, `.claude/skills/` and `.cursor/skills/`, keeps the project's own folders, and removes links to skills the package no longer ships. No dependencies, Node 18+.

## 1.0.0

- Added `draft-pr`: drafts the commit message and writes the PR description to `draft-pr.md`, filled into the project's pull request template.
- Added `pr-comments`: reads a pull request's review comments and applies only the ones worth applying, without posting anything to GitHub.
