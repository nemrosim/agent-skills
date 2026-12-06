#!/usr/bin/env node
/**
 * Links this package's skills into the project that installed it.
 *
 *   .agents/skills/<name>  -> node_modules/@nemrosim/agent-skills/skills/<name>
 *   .claude/skills/<name>  -> ../../.agents/skills/<name>
 *   .cursor/skills/<name>  -> ../../.agents/skills/<name>
 *
 * Every link is relative, so a project folder can move. A real folder is
 * never replaced: the project's own copy wins, with a warning. Links to a
 * skill this package no longer ships are removed.
 *
 * Usage, from the project root (`npm` runs `prepare` there):
 *   agent-skills link     create or fix the links
 *   agent-skills help
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SHARED_DIR = '.agents/skills';
export const AGENT_DIRS = ['.claude/skills', '.cursor/skills'];
const SKILL_FILE = 'SKILL.md';

const PACKAGE_SKILLS_DIR = path.join(
  path.dirname(fs.realpathSync(fileURLToPath(import.meta.url))),
  '..',
  'skills',
);

const getEntryStat = (entryPath) => {
  try {
    return fs.lstatSync(entryPath);
  } catch {
    return undefined;
  }
};

/** Skill folders (with a `SKILL.md`) in `skillsDir`, sorted. */
export const getPackageSkillNames = (args) => {
  const { skillsDir } = args;

  if (!fs.existsSync(skillsDir)) {
    return [];
  }

  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => {
      return (
        entry.isDirectory() &&
        fs.existsSync(path.join(skillsDir, entry.name, SKILL_FILE))
      );
    })
    .map((entry) => {
      return entry.name;
    })
    .sort((left, right) => {
      return left.localeCompare(right);
    });
};

/**
 * Makes `linkPath` a symlink to `target` and says what it did. A real file or
 * folder there is kept, and so is a link that already points at `target`.
 */
const ensureLink = (args) => {
  const { linkPath, target, label } = args;
  const stat = getEntryStat(linkPath);

  if (stat && !stat.isSymbolicLink()) {
    return `kept ${label}: it is a real folder, not a link (remove it to use the packaged skill)`;
  }

  if (stat && fs.readlinkSync(linkPath) === target) {
    return undefined;
  }

  fs.mkdirSync(path.dirname(linkPath), { recursive: true });

  if (stat) {
    fs.unlinkSync(linkPath);
  }

  fs.symlinkSync(target, linkPath, 'dir');

  return `linked ${label}`;
};

/** Removes `linkPath` when it is a symlink; real folders are left alone. */
const removeLink = (args) => {
  const { linkPath, label } = args;
  const stat = getEntryStat(linkPath);

  if (!stat || !stat.isSymbolicLink()) {
    return undefined;
  }

  fs.unlinkSync(linkPath);

  return `removed ${label}`;
};

/**
 * Shared links that point into `skillsDir` at a skill it no longer has: a
 * skill dropped from the package, or a link left from an older install.
 */
const getStaleSkillNames = (args) => {
  const { projectDir, skillsDir, skillNames } = args;
  const sharedPath = path.join(projectDir, SHARED_DIR);

  if (!fs.existsSync(sharedPath)) {
    return [];
  }

  /** Links are written relative to the shared folder, so compare that text. */
  const packageTarget = path.relative(sharedPath, skillsDir);

  return fs.readdirSync(sharedPath).filter((name) => {
    const linkPath = path.join(sharedPath, name);
    const stat = getEntryStat(linkPath);

    if (!stat || !stat.isSymbolicLink() || skillNames.includes(name)) {
      return false;
    }

    return path.dirname(fs.readlinkSync(linkPath)) === packageTarget;
  });
};

/** Links every skill in `skillsDir` into `projectDir`; returns what changed. */
export const linkSkills = (args) => {
  const { projectDir, skillsDir = PACKAGE_SKILLS_DIR } = args;
  const skillNames = getPackageSkillNames({ skillsDir });
  const messages = [];
  const sharedPath = path.join(projectDir, SHARED_DIR);

  for (const name of skillNames) {
    messages.push(
      ensureLink({
        linkPath: path.join(sharedPath, name),
        target: path.relative(sharedPath, path.join(skillsDir, name)),
        label: `${SHARED_DIR}/${name}`,
      }),
    );

    for (const agentDir of AGENT_DIRS) {
      messages.push(
        ensureLink({
          linkPath: path.join(projectDir, agentDir, name),
          target: path.join('..', '..', SHARED_DIR, name),
          label: `${agentDir}/${name}`,
        }),
      );
    }
  }

  for (const name of getStaleSkillNames({ projectDir, skillsDir, skillNames })) {
    for (const dir of [SHARED_DIR, ...AGENT_DIRS]) {
      messages.push(
        removeLink({
          linkPath: path.join(projectDir, dir, name),
          label: `${dir}/${name} (no longer in the package)`,
        }),
      );
    }
  }

  return messages.filter(Boolean);
};

const HELP_TEXT = `agent-skills link   link this package's skills into the current project:
  ${SHARED_DIR}/<name> -> the packaged skill
${AGENT_DIRS.map((dir) => {
  return `  ${dir}/<name> -> ../../${SHARED_DIR}/<name>`;
}).join('\n')}
Real folders are never replaced. Run it from the project root, e.g. in "prepare".`;

const main = () => {
  const [command = 'link'] = process.argv.slice(2);

  switch (command) {
    case 'link': {
      const messages = linkSkills({ projectDir: process.cwd() });
      const skillCount = getPackageSkillNames({
        skillsDir: PACKAGE_SKILLS_DIR,
      }).length;

      for (const message of messages) {
        console.log(`agent-skills: ${message}`);
      }

      console.log(`agent-skills: ${skillCount} skill(s) linked`);
      break;
    }
    case 'help':
    case '--help':
    case '-h': {
      console.log(HELP_TEXT);
      break;
    }
    default: {
      console.error(`agent-skills: unknown command "${command}" (try: link, help)`);
      process.exitCode = 1;
    }
  }
};

const isRunDirectly =
  Boolean(process.argv[1]) &&
  pathToFileURL(fs.realpathSync(process.argv[1])).href ===
    pathToFileURL(fs.realpathSync(fileURLToPath(import.meta.url))).href;

if (isRunDirectly) {
  try {
    main();
  } catch (error) {
    console.error(
      `agent-skills: ${error instanceof Error ? error.message : error}`,
    );
    process.exitCode = 1;
  }
}
