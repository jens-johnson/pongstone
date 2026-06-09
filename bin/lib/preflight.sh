# Pre-flight checks — sourced by bin/ wrappers that need a healthy environment.
# Validates Node version, pnpm presence, and that we're in the project root.

if [ -n "${__BIN_LIB_PREFLIGHT_LOADED:-}" ]; then return; fi
__BIN_LIB_PREFLIGHT_LOADED=1

# shellcheck source=./log.sh
. "$(dirname "${BASH_SOURCE[0]}")/log.sh"

preflight() {
  # 1. Project root
  if [ ! -f "package.json" ]; then
    die "Run this from the project root (no package.json here)."
  fi

  # 2. Node version matches .nvmrc
  if [ -f .nvmrc ]; then
    required="$(cat .nvmrc | tr -d 'v[:space:]')"
    actual="$(node --version 2>/dev/null | sed 's/^v//' | cut -d. -f1)"
    if [ -z "$actual" ]; then
      die "Node not found. Install Node $required (see .nvmrc)."
    fi
    if [ "${actual%%.*}" != "${required%%.*}" ]; then
      log_warn "Node version mismatch — using $actual, .nvmrc wants $required."
      log_dim "  Run \`nvm use\` (or use direnv) to switch."
    fi
  fi

  # 3. pnpm presence
  if ! command -v pnpm >/dev/null 2>&1; then
    die "pnpm not found. Enable Corepack with: corepack enable"
  fi
}
