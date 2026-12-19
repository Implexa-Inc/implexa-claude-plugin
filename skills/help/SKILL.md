---
description: 'Show how to find expert agents in Tukido, your current balance and plan. Only when the user explicitly types /implexa:help.'
disable-model-invocation: true
---

# Tukido help

When the user invokes `/implexa:help`, return the page below as a markdown reply, with one substitution: the credit balance block at the top is populated from a live `get_credits` call. Don't paraphrase the rest, don't expand, don't add your own commentary. Just print this page.

## Step 1 - Fetch the credit balance (free, no-side-effect)

Call **`get_credits`**. The response shape:

```
{
  credits:        <remaining>,
  plan_display:   'Free' | 'Starter' | 'Growth' | 'Pro' | 'Scale',
  plan_status:    'active' | 'past_due' | 'canceled',
  plan_quota:     <total monthly credits>,
  usage_pct:      <0-100>,
  low_balance:    <bool, true if remaining < 100>,
  is_admin_bridge:<bool>,
  is_enterprise:  <bool>,
  billing_url:    'https://admin.implexa.ai/p2p/billing',
}
```

If the call errors (key missing / revoked / network), still render the page but replace the balance block with: `> Account balance unavailable. Open Tukido Desktop and check your connection.`

## Step 2 - Render the page

Use this template, substituting the balance values from Step 1:

```
### 💳 Your account

**Plan**: <plan_display> · <plan_status>
**Credits**: <credits> / <plan_quota>  (<100 - usage_pct>% available)
```

If `low_balance: true`, append: `⚠️ Running low. Top up at <billing_url>.`
If `is_admin_bridge: true` OR `is_enterprise: true`, replace the credits line with: `**Enterprise account** - org-level usage at https://admin.implexa.ai/analytics/usage-tool.`

Then below the balance, render this page verbatim:

```
### Expert recommendations

Connect Claude Code in Tukido Desktop during setup. To check the connection later, open **Settings → Connections → AI engines**, choose **Manage on this Mac** and look for **Expert recommendations**.

Try asking “Turn my spreadsheet into a board report with a chart. Show me my options first.” Claude can send a short, non-identifying summary and format hints to Tukido to look for a match. Ask for direct or offline work to skip this check.

If Claude offers a code, click the Tukido icon in the Mac menu bar and choose **Review proposal** with that code. You choose the file and confirm any run in Tukido Desktop.

### Manage your agents

- [Build an agent](https://app.implexa.ai/create) from a description or playbook.
- Open [Your agents](https://app.implexa.ai/workflows?tab=manage) to start a run or manage schedules.
- Browse the [Expert Agents Marketplace](https://app.implexa.ai/workflows?tab=rent).
- Open [Work](https://app.implexa.ai/work) to answer questions and review results.

[Download Tukido](https://implexa.ai/install) · [Connected installs](https://app.implexa.ai/settings/api-keys) · [Billing](https://admin.implexa.ai/p2p/billing)
```

## Step 3 - Notes for the model

- This page replaces both the old `/implexa:help` (the command catalogue) and the old `/implexa:credits` (credit balance display). Both are folded in.
- Keep the original command namespace `/implexa:help`. Refer to the app as Tukido.
- Keep the balance display under 4 lines. Users want a number, not a tutorial.
- For `low_balance: true`, lead with the warning so users adjust before kicking off a credit-heavy agent run.
- For admin-bridged enterprise accounts, don't echo the placeholder 999999 credit count. Just say "enterprise" and point at the org analytics URL.
