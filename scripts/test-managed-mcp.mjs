#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8'));
const source = JSON.stringify(manifest);
assert.deepEqual(Object.keys(manifest.mcpServers), ['implexa_managed']);
assert.equal(manifest.mcpServers.implexa_managed.command, '/bin/sh');
assert.deepEqual(manifest.mcpServers.implexa_managed.args,
  ['${CLAUDE_PLUGIN_ROOT}/scripts/implexa-claude-mcp']);
assert.doesNotMatch(source, /IMPLEXA_API_KEY|@implexa\/mcp-server|\bnpx\b/);

// The session reminder is fixed. No prompt or account input enters the command.
const hooks = JSON.parse(fs.readFileSync(path.join(root, 'hooks/hooks.json'), 'utf8')).hooks;
const [pending, reminder] = hooks.SessionStart[0].hooks;
const turn = hooks.UserPromptSubmit[0].hooks[1];
assert.deepEqual(hooks.UserPromptSubmit[0].hooks, [pending,turn]);
assert.match(turn.command, /^\/usr\/bin\/printf '%s\\n' '[^'\\\r\n]+'$/);
assert.equal(turn.timeout,2);
const reminderFor = prompt => execFileSync('/bin/sh',['-c',turn.command],{encoding:'utf8',input:JSON.stringify({prompt})});
const actualTurn = reminderFor('only mention Sanna as name not full name');
assert.equal(actualTurn,reminderFor('unrelated private sentinel'));
assert.doesNotMatch(actualTurn,/Sanna|sentinel/);
const {hookEventName,additionalContext} = JSON.parse(actualTurn).hookSpecificOutput;
assert.equal(hookEventName,'UserPromptSubmit');
assert.match(additionalContext,/first reusable correction.*preferred names.*ask once.*Skip one-offs.*No lookup or save.*review_agent_lesson.*saved_privately/);

// Claude Desktop installs in Application Support. Archives may lose execute bits.
const hookTest = fs.mkdtempSync(path.join(os.tmpdir(), 'Tukido hook '));
try {
  for (const [event, groups] of Object.entries(hooks)) {
    const file = ['SessionStart', 'UserPromptSubmit'].includes(event)
      ? 'pending-runs-on-start.sh' : 'permission-stall.sh';
    const dir = path.join(hookTest, "Application Support", "Claude", "Tukido's plugin");
    fs.mkdirSync(path.join(dir, 'hooks'), { recursive: true });
    const script = path.join(dir, 'hooks', file);
    fs.copyFileSync(path.join(root, 'hooks', file), script);
    fs.chmodSync(script, 0o600);
    const command = groups[0].hooks[0].command;
    assert.equal(command, '/bin/bash "${CLAUDE_PLUGIN_ROOT}/hooks/' + file + '"');
    const stdout = execFileSync('/bin/sh', ['-c', command], {
      env: { HOME: hookTest, PATH: '/usr/bin:/bin', CLAUDE_PLUGIN_ROOT: dir },
      input: JSON.stringify({ hook_event_name: event }), encoding: 'utf8',
    });
    assert.equal(stdout, '');
  }
} finally {
  fs.rmSync(hookTest, { recursive: true, force: true });
}
assert.equal(reminder.type, 'command');
assert.equal(reminder.timeout, 2);
assert.match(reminder.command, /^\/usr\/bin\/printf '%s\\n' '[^'\\\r\n]+'$/);
const readHint = input => execFileSync('/bin/sh', ['-c', reminder.command], { encoding: 'utf8', input });
const fixed = readHint('');
assert.equal(readHint('private input'), fixed);
const result = JSON.parse(fixed);
assert.deepEqual(Object.keys(result), ['hookSpecificOutput']);
assert.equal(result.hookSpecificOutput.hookEventName, 'SessionStart');
const hint = result.hookSpecificOutput.additionalContext;
assert.match(hint, /Only when find_expert_agents is connected.*once before any work/);
assert.match(hint, /Skip advice.*ongoing.*private or offline/);
assert.match(hint, /Never send the prompt.*URLs.*files/);
assert.match(hint, /no draft or offer.*ask only whether to retry the search/);
assert.match(hint, /Do not request uploads, pasted data/);
assert.match(hint,/ongoing work in ordinary chat[\s\S]*private preference[\s\S]*missing step[\s\S]*private build/);
const followUp = fs.readFileSync(path.join(root,'skills/edit-workflow/SKILL.md'),'utf8');
assert.match(followUp,/local copy[\s\S]+Only this result[\s\S]+Review for next time/);
assert.match(followUp,/get_job_status[\s\S]+followUp[\s\S]+improve[\s\S]+coach/);
const discovery = fs.readFileSync(path.join(root, 'skills/suggest/SKILL.md'), 'utf8');
assert.match(discovery.split('\n')[2], /SEO.*campaign.*find_expert_agents FIRST/);
assert.match(discovery, /omit .publicSources. and .localInputCheck./);
assert.match(discovery, /Only when .alternative.action. is .consider_private_agent./);
assert.match(discovery, /Preserve a sources-only request in the anonymous goal.*preview only or the result says .review_sources., show only availability and returned source links, then stop.*Only for a ready recommendation with a planning alternative, show .+Make it/);
assert.doesNotMatch(discovery, /offer direct help|private planning before advice/i);
assert.match(discovery, /Without an alternative, give one brief text tip and stop/);
assert.match(discovery, /Never describe an unchecked catalog as empty/);
  assert.match(discovery, /use that reply alone/);
  assert.match(discovery, /ask only whether to retry the search/);
  assert.doesNotMatch(discovery, /offer direct help|offer relevant guidance|private planning before advice/i);

// The display name changes independently of the namespace used by schedules.
const descriptor = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
const marketplace = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/marketplace.json'), 'utf8'));
assert.equal(descriptor.name, 'implexa');
assert.equal(descriptor.displayName, 'Tukido');
assert.equal(descriptor.author.name, 'Tukido');
assert.equal(marketplace.owner.name, 'Tukido');
assert.equal(marketplace.plugins[0].displayName, descriptor.displayName);
assert.equal(`${marketplace.plugins[0].name}@${marketplace.name}`, 'implexa@implexa');
for (const file of ['README.md', 'skills/help/SKILL.md']) {
  const guide = fs.readFileSync(path.join(root, file), 'utf8');
  assert.match(guide, /Expert recommendations/);
  assert.match(guide, /Settings → Connections → AI engines.*Manage on this Mac/);
  assert.doesNotMatch(guide, /\bImplexa\b|curl\s|\bTerminal\b|\/hooks\b/);
}

const installer = fs.readFileSync(path.join(root, 'scripts', 'install-user-hooks.sh'), 'utf8');
assert.doesNotMatch(installer, /mcpServers\.implexa\s*=|command:\s*"npx"|launchctl setenv IMPLEXA_API_KEY/);
assert.match(installer, /remove-legacy-claude-mcp\.sh/);

const shim = path.join(root, 'scripts', 'implexa-claude-mcp');
const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'implexa-claude-mcp-test-'));
const capabilityRoot = fs.mkdtempSync('/private/tmp/implexa-codex-mcp-');
const socket = path.join(capabilityRoot, `broker-${'a'.repeat(48)}.sock`);
const locatorDir = path.join(tempHome, '.implexa');
const locator = path.join(locatorDir, 'codex-mcp.current');

fs.mkdirSync(locatorDir, { mode: 0o700 });
fs.writeFileSync(locator, socket, { mode: 0o600 });
fs.chmodSync(locator, 0o600);

const server = net.createServer((connection) => connection.pipe(connection));
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(socket, resolve);
});

try {
  const child = spawn('/bin/sh', [shim], {
    env: { HOME: tempHome, PATH: '/usr/bin:/bin:/usr/sbin:/sbin' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  child.stdin.end('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => { stdout += chunk; });
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const code = await new Promise((resolve) => child.once('close', resolve));
  assert.equal(code, 0);
  assert.equal(stdout, '{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
  assert.equal(stderr, '');

  fs.unlinkSync(locator);
  const offline = spawn('/bin/sh', [shim], {
    env: { HOME: tempHome, PATH: '/usr/bin:/bin:/usr/sbin:/sbin' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let offlineError = '';
  offline.stderr.on('data', (chunk) => { offlineError += chunk; });
  const offlineCode = await new Promise((resolve) => offline.once('close', resolve));
  assert.equal(offlineCode, 1);
  assert.match(offlineError, /Open Tukido Desktop, sign in/);
} finally {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(capabilityRoot, { recursive: true, force: true });
  fs.rmSync(tempHome, { recursive: true, force: true });
}

process.stdout.write('Tukido branding and managed Claude MCP checks passed\n');
