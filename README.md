# agent-skills

My agent skills, kept in one place and installed into each project at a fixed version, instead of copying them from repo to repo.

| Skill         | What it does                                                                                |
| ------------- | ------------------------------------------------------------------------------------------- |
| `draft-pr`    | `/draft-pr`: commit message and checklist in the terminal, PR description in `draft-pr.md`  |
| `pr-comments` | `/pr-comments <PR URL>`: triages a PR's review comments and applies the ones worth applying |

The skills are generic. Anything specific to a project (the pull request template, the Jira link, the checklist, allowed commit types) comes from that project's own files: `.github/PULL_REQUEST_TEMPLATE.md`, `AGENTS.md`, `CLAUDE.md`.

## Use it in a project

Install a release by its tag, as a dev dependency, and link its skills:

```bash
npm install -D "github:nemrosim/agent-skills#v1.4.0"
npx agent-skills link
```

`npm install <package>` doesn't run the project's own `prepare`, hence the second command. Every later `npm install` and `npm ci` links the skills through `prepare`:

```json
{
  "scripts": {
    "prepare": "agent-skills link"
  }
}
```

`agent-skills link` (no dependencies, Node 18+) creates relative links:

```text
.agents/skills/<name>  -> node_modules/@nemrosim/agent-skills/skills/<name>   (Cursor, Codex, …)
.claude/skills/<name>  -> ../../.agents/skills/<name>                          (Claude Code)
.cursor/skills/<name>  -> ../../.agents/skills/<name>                          (Cursor)
```

A real folder the project already has under a skill's name is kept, with a warning: remove it to use the packaged skill. Links to a skill a newer version no longer ships are removed, under pnpm too, where every version lives in its own folder; a link the project made itself is never removed.

Git-ignore the `.agents/skills` links, since they point into `node_modules` and `npm install` recreates them:

```gitignore
/.agents/skills/draft-pr
/.agents/skills/pr-comments
```

The `.claude/skills` and `.cursor/skills` links can be committed or ignored: they only point at `.agents/skills`.

## Check for and take an update

```bash
git ls-remote --tags https://github.com/nemrosim/agent-skills   # released versions
npm install -D "github:nemrosim/agent-skills#v1.4.0"            # move to one
npx agent-skills link                                           # update the links
```

`package.json` names the tag and `package-lock.json` records its commit, so every clone and CI run gets exactly that version. Read `CHANGELOG.md` for what changed, and the diff between the two versions: the linker runs on every install and the skills steer every agent session.

A tag can be moved to another commit, and `npm update` / `pnpm update` would follow it. For a fixed pin, install the tag's commit instead (`git ls-remote https://github.com/nemrosim/agent-skills 'refs/tags/<tag>' 'refs/tags/<tag>^{}'` prints it): `pnpm add -D "github:nemrosim/agent-skills#<commit>"`.

## Release a new version

1. Edit a skill under `skills/<name>/SKILL.md`, or add a `skills/<name>/` folder. Keep `package.json` free of lifecycle scripts (`prepare`, `prepack`, `install`, …) and dependencies of any kind: projects install the package from GitHub, and npm and pnpm prepare a git-hosted package when they fetch it, running those scripts and installing those dependencies on the project's machines. The tests fail if either appears.
2. Run `npm test`.
3. Add a `CHANGELOG.md` entry and raise `version` in `package.json`: minor for a new skill or behaviour, patch for wording, major when a project has to change something to keep working.
4. Commit, tag and push:

   ```bash
   git commit -am "chore: release v1.4.0"
   git tag v1.4.0
   git push && git push --tags
   ```
