# Tukido for Claude Code

Ask Claude to find an expert agent for a video, animation, slide deck or report. Review the proposal in Tukido Desktop, choose the file yourself and follow the result in [Work](https://app.implexa.ai/work).

## Connect on Mac

1. [Download Tukido Desktop](https://implexa.ai/install), open it and sign in.
2. Connect Claude Code during setup. If you already use Tukido, open **Settings → Connections → AI engines** and choose **Manage on this Mac**.
3. Check **Expert recommendations**. Keep Tukido Desktop open and start a new Claude Code session after connecting.

At session start the plugin gives Claude a fixed reminder to check options before offering work. The reminder reads no prompts or files and makes no network requests. Claude decides when to check. The optional Codex reminder only applies to Codex.

## Ask for a finished file

> Turn my walkthrough into a 40-second vertical house tour with captions. Show me my options first.

For a new deliverable such as an audit, campaign, sales summary or video, Claude can send Tukido a short, non-identifying summary and known format hints to look for a match. The lookup sends no files and starts no work or spending. Ask Claude to work directly, privately or offline to skip it.

If Claude gives you a review code, click the Tukido icon in the Mac menu bar and choose **Review proposal** with that code. Review the inputs, permissions and costs before confirming a run. The latest 32 proposals are available for up to 30 minutes in the linked session. After a restart or account change, check Work for an existing run.

## Manage your agents

- [Build an agent](https://app.implexa.ai/create) from a description or playbook.
- Open [Your agents](https://app.implexa.ai/workflows?tab=manage) to start a run or manage schedules.
- Browse the [Expert Agents Marketplace](https://app.implexa.ai/workflows?tab=rent).
- Open [Work](https://app.implexa.ai/work) to answer questions and review results.

## Existing installations

The plugin keeps its original ID `implexa@implexa`. Existing commands and schedules keep working under that name. In Claude Code, `/implexa:help` shows your plan, available credits and links to Tukido. The scheduler calls `/implexa:run-scheduled` internally.

If Claude cannot see the tools, check the connection under **Manage on this Mac**. If you also have a separate copy in Claude Desktop, check **Plugins → Your plugins** for a Tukido update. Start a new local Claude Code session afterward.

## How the connection works

- The plugin includes a local MCP transport. Tukido Desktop manages the account credential for that connection. No API key goes in Claude's MCP configuration.
- Background hooks check for pending requests and alert Tukido when a run stalls on permissions. Earlier installers may have created a separate `~/.claude/implexa.env` for these hooks.
- Signing out of Tukido Desktop closes the local connection. Manage existing API keys in [Connected installs](https://app.implexa.ai/settings/api-keys).

The [MIT license](./LICENSE) covers the plugin and its scripts. Tukido hosts the dashboard, catalog and service.

[Tukido](https://implexa.ai) · [Agent format docs](https://implexa.ai/claude-skills) · [Support](mailto:hello@implexa.ai)

### Feedback on a completed result

Where enabled, the prompt-submit reminder prints the same short instruction each turn. It does not read or store your message. Your chat model can offer to remember an individual correction privately. A one-time edit changes no defaults. Look for a confirmed save before relying on the rule in a future run. Hook trust stays under your control.
