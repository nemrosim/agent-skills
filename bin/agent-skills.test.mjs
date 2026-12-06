import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { getPackageSkillNames, linkSkills } from './agent-skills.mjs';

let rootDir;
let projectDir;
let skillsDir;

const writeSkill = (args) => {
  const skillDir = path.join(args.dir, args.name);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), `---\nname: ${args.name}\n---\n`);
};

const readSkillThrough = (args) => {
  return fs.readFileSync(path.join(projectDir, args.dir, args.name, 'SKILL.md'), 'utf8');
};

beforeEach(() => {
  rootDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-')));
  projectDir = path.join(rootDir, 'project');
  skillsDir = path.join(projectDir, 'node_modules', '@nemrosim', 'agent-skills', 'skills');
  fs.mkdirSync(projectDir, { recursive: true });
});

afterEach(() => {
  fs.rmSync(rootDir, { recursive: true, force: true });
});

describe('getPackageSkillNames', () => {
  it('lists only folders with a SKILL.md, sorted', () => {
    writeSkill({ dir: skillsDir, name: 'pr-comments' });
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    fs.mkdirSync(path.join(skillsDir, 'notes'));

    assert.deepEqual(getPackageSkillNames({ skillsDir }), ['draft-pr', 'pr-comments']);
  });

  it('returns nothing when the folder is missing', () => {
    assert.deepEqual(getPackageSkillNames({ skillsDir }), []);
  });
});

describe('linkSkills', () => {
  it('links each skill into .agents, .claude and .cursor with relative links', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });

    const messages = linkSkills({ projectDir, skillsDir });

    assert.equal(
      fs.readlinkSync(path.join(projectDir, '.agents/skills/draft-pr')),
      '../../node_modules/@nemrosim/agent-skills/skills/draft-pr',
    );
    assert.equal(
      fs.readlinkSync(path.join(projectDir, '.claude/skills/draft-pr')),
      '../../.agents/skills/draft-pr',
    );
    assert.equal(
      fs.readlinkSync(path.join(projectDir, '.cursor/skills/draft-pr')),
      '../../.agents/skills/draft-pr',
    );
    assert.match(readSkillThrough({ dir: '.claude/skills', name: 'draft-pr' }), /name: draft-pr/);
    assert.equal(messages.length, 3);
  });

  it('changes nothing on a second run', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    linkSkills({ projectDir, skillsDir });

    assert.deepEqual(linkSkills({ projectDir, skillsDir }), []);
  });

  it('keeps a real folder the project has under the same name', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    writeSkill({ dir: path.join(projectDir, '.agents/skills'), name: 'draft-pr' });

    const messages = linkSkills({ projectDir, skillsDir });

    assert.ok(fs.lstatSync(path.join(projectDir, '.agents/skills/draft-pr')).isDirectory());
    assert.ok(messages.some((message) => message.startsWith('kept .agents/skills/draft-pr')));
  });

  it('repoints a link that points somewhere else', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    fs.mkdirSync(path.join(projectDir, '.claude/skills'), { recursive: true });
    fs.symlinkSync('../../somewhere/draft-pr', path.join(projectDir, '.claude/skills/draft-pr'));

    linkSkills({ projectDir, skillsDir });

    assert.equal(
      fs.readlinkSync(path.join(projectDir, '.claude/skills/draft-pr')),
      '../../.agents/skills/draft-pr',
    );
  });

  it('removes the links of a skill the package no longer ships', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    writeSkill({ dir: skillsDir, name: 'old-skill' });
    linkSkills({ projectDir, skillsDir });
    fs.rmSync(path.join(skillsDir, 'old-skill'), { recursive: true });

    linkSkills({ projectDir, skillsDir });

    for (const dir of ['.agents/skills', '.claude/skills', '.cursor/skills']) {
      assert.equal(fs.existsSync(path.join(projectDir, dir, 'old-skill')), false);
      assert.equal(
        fs.lstatSync(path.join(projectDir, dir, 'draft-pr')).isSymbolicLink(),
        true,
      );
    }
  });

  it('leaves links to other skills alone', () => {
    writeSkill({ dir: skillsDir, name: 'draft-pr' });
    writeSkill({ dir: path.join(projectDir, 'vendor'), name: 'other' });
    fs.mkdirSync(path.join(projectDir, '.agents/skills'), { recursive: true });
    fs.symlinkSync('../../vendor/other', path.join(projectDir, '.agents/skills/other'));

    linkSkills({ projectDir, skillsDir });

    assert.equal(fs.readlinkSync(path.join(projectDir, '.agents/skills/other')), '../../vendor/other');
  });
});
