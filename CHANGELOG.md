# Changelog

## 1.1.0

- Added the `agent-skills link` command: links every skill into the project's `.agents/skills/`, `.claude/skills/` and `.cursor/skills/`, keeps the project's own folders, and removes links to skills the package no longer ships. No dependencies, Node 18+.

## 1.0.0

- Added `draft-pr`: drafts the commit message and writes the PR description to `draft-pr.md`, filled into the project's pull request template.
- Added `pr-comments`: reads a pull request's review comments and applies only the ones worth applying, without posting anything to GitHub.
