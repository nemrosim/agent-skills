# agent-skills

My agent skills, kept in one place and installed into each project at a fixed version, instead of copying them from repo to repo.

| Skill         | What it does                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `draft-pr`    | `/draft-pr`: commit message and checklist in the terminal, PR description in `draft-pr.md`     |
| `pr-comments` | `/pr-comments <PR URL>`: triages a PR's review comments and applies the ones worth applying |

The skills are generic. Anything specific to a project (the pull request template, the Jira link, the checklist, allowed commit types) comes from that project's own files: `.github/PULL_REQUEST_TEMPLATE.md`, `AGENTS.md`, `CLAUDE.md`.

## Use it in a project

The project installs this repo by tag as a dev dependency, and the [`skills` CLI](https://github.com/vercel-labs/skills) links every `skills/<name>/SKILL.md` into the agents' folders (`.agents/skills/` for Cursor and others, `.claude/skills/` for Claude Code) on every `npm install`:

```bash
npm install -D skills "github:nemrosim/agent-skills#v1.0.0"
```

```json
{
  "scripts": {
    "prepare": "skills sync -a claude-code cursor -y"
  }
}
```

Then git-ignore the links, since `npm install` recreates them:

```gitignore
# Agent skills linked from @nemrosim/agent-skills by `skills sync`
/.agents/skills/draft-pr
/.agents/skills/pr-comments
/.claude/skills/draft-pr
/.claude/skills/pr-comments
```

Commit `skills-lock.json`: it records each skill's package version and content hash, and `skills sync` in CI fails when the installed skills don't match it.

## Check for and take an update

```bash
git ls-remote --tags https://github.com/nemrosim/agent-skills   # released versions
npm install -D "github:nemrosim/agent-skills#v1.1.0"            # move to one
```

`npm install` re-runs `skills sync`, which updates the links and `skills-lock.json`. Read `CHANGELOG.md` for what changed.

## Release a new version

1. Edit the skill under `skills/<name>/SKILL.md` (or add a new `skills/<name>/` folder).
2. Add a `CHANGELOG.md` entry and raise `version` in `package.json` (minor for a new skill or behaviour, patch for wording, major when a project has to change something to keep working).
3. Commit, tag and push:

   ```bash
   git commit -am "chore: release v1.1.0"
   git tag v1.1.0
   git push && git push --tags
   ```
