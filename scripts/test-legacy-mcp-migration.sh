#!/bin/sh
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
TMP="$(mktemp -d /tmp/implexa-claude-config-test.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT HUP INT TERM
CONFIG="$TMP/claude_desktop_config.json"

# Model a macOS launchd session without reading any real environment value.
# The helper must issue the exact fixed unset list and never call getenv.
mkdir -p "$TMP/bin"
cat > "$TMP/bin/uname" <<'SH'
#!/bin/sh
printf 'Darwin\n'
SH
cat > "$TMP/bin/launchctl" <<'SH'
#!/bin/sh
printf '%s\n' "$*" >> "$IMPLEXA_LAUNCHCTL_AUDIT"
SH
chmod +x "$TMP/bin/uname" "$TMP/bin/launchctl"
export IMPLEXA_LAUNCHCTL_AUDIT="$TMP/launchctl.audit"
PATH="$TMP/bin:$PATH" "$ROOT/scripts/remove-legacy-claude-mcp.sh" "$TMP/absent.json"
cat > "$TMP/expected.audit" <<'EOF'
unsetenv IMPLEXA_API_KEY
unsetenv IMPLEXA_API_URL
unsetenv IMPLEXA_INSTALL_TOKEN
unsetenv IMPLEXA_API_BASE_URL
unsetenv IMPLEXA_HOOK_DEBUG
EOF
cmp "$TMP/launchctl.audit" "$TMP/expected.audit"
if grep -q 'getenv' "$TMP/launchctl.audit"; then
  echo 'legacy launch environment was read' >&2
  exit 1
fi
rm -f "$TMP/launchctl.audit"

cat > "$CONFIG" <<'JSON'
{
  "theme": "dark",
  "mcpServers": {
    "other": {"command": "other"},
    "implexa": {"command": "npx", "args": ["-y", "@implexa/mcp-server"], "env": {"IMPLEXA_API_KEY": "secret"}},
    "implexa-managed": {"command": "foreign-stale"},
    "implexa_managed": {"command": "foreign-stale-2"}
  }
}
JSON
chmod 644 "$CONFIG"
PATH="$TMP/bin:$PATH" "$ROOT/scripts/remove-legacy-claude-mcp.sh" "$CONFIG"
[ "$(jq -r '.theme' "$CONFIG")" = "dark" ]
[ "$(jq -r '.mcpServers.other.command' "$CONFIG")" = "other" ]
[ "$(jq -r '.mcpServers | has("implexa") or has("implexa-managed") or has("implexa_managed")' "$CONFIG")" = "false" ]
[ "$(stat -f '%Lp' "$CONFIG" 2>/dev/null || stat -c '%a' "$CONFIG")" = "600" ]

cp "$CONFIG" "$CONFIG.before"
PATH="$TMP/bin:$PATH" "$ROOT/scripts/remove-legacy-claude-mcp.sh" "$CONFIG"
cmp "$CONFIG" "$CONFIG.before"

printf '{broken' > "$CONFIG"
cp "$CONFIG" "$CONFIG.before"
if PATH="$TMP/bin:$PATH" "$ROOT/scripts/remove-legacy-claude-mcp.sh" "$CONFIG" >/dev/null 2>&1; then
  echo 'malformed config was accepted' >&2
  exit 1
fi
cmp "$CONFIG" "$CONFIG.before"

printf '%s\n' 'legacy Claude MCP migration: 10/10 passed'

# Uninstall may name a startup file without exposing any matching line.
# Keep the mock launchctl first on PATH and isolate every app-owned path.
for fixture_home in "$TMP/home" "$TMP/home with spaces"; do
  mkdir -p "$fixture_home"
  printf '%s\n' 'export IMPLEXA_API_KEY=sentinel-private-key' > "$fixture_home/.zshrc"
  printf '%s\n' 'export IMPLEXA_INSTALL_TOKEN=sentinel-private-token' > "$fixture_home/.bash_profile"
  printf '%s\n' 'export OTHER=sentinel-unrelated' > "$fixture_home/.profile"
  cp "$fixture_home/.zshrc" "$TMP/before-zshrc"
  cp "$fixture_home/.bash_profile" "$TMP/before-bash"
  cp "$fixture_home/.profile" "$TMP/before-profile"
  env -i HOME="$fixture_home" PATH="$TMP/bin:/usr/bin:/bin" IMPLEXA_LAUNCHCTL_AUDIT="$TMP/uninstall-launchctl.audit" \
    /bin/bash "$ROOT/scripts/uninstall.sh" > "$TMP/uninstall.out" 2>&1
  if grep -Fq 'sentinel-' "$TMP/uninstall.out"; then
    echo 'uninstall disclosed a shell startup value' >&2
    exit 1
  fi
  grep -Fq '.zshrc' "$TMP/uninstall.out"
  grep -Fq '.bash_profile' "$TMP/uninstall.out"
  if grep -Fq '.profile' "$TMP/uninstall.out"; then
    echo 'uninstall listed an unaffected startup file' >&2
    exit 1
  fi
  cmp "$fixture_home/.zshrc" "$TMP/before-zshrc"
  cmp "$fixture_home/.bash_profile" "$TMP/before-bash"
  cmp "$fixture_home/.profile" "$TMP/before-profile"
done
echo 'uninstall warning shows affected filenames only'
