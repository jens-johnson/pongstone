#!/usr/bin/env bash
# bin/configure-github-repo — apply standard repo settings via `gh api`.
#
# Idempotent: safe to re-run. Pulls owner/repo from the `origin` git remote.
# Requires: gh CLI authenticated (`gh auth status`).
#
# Settings applied:
#   - Default branch: main
#   - Branch protection on main (PR review, status checks, linear history,
#     signed commits, no force-push, no deletion)
#   - Auto-delete head branches after merge
#   - Squash-only merges
#   - Required status checks: lint, typecheck, unit, build, e2e (×5), codeql

set -euo pipefail

cd "$(dirname "$0")/.."

# shellcheck source=lib/log.sh
. bin/lib/log.sh

# --- Resolve owner/repo from git remote -------------------------------------
remote_url=$(git remote get-url origin 2>/dev/null || true)
if [ -z "$remote_url" ]; then
  die "No 'origin' git remote found. Run \`gh repo create\` first."
fi

# Parse owner/repo from either https or ssh URL.
repo_slug=$(echo "$remote_url" \
  | sed -E 's#^(https?://[^/]+/|git@[^:]+:)##' \
  | sed -E 's#\.git$##')

owner=$(echo "$repo_slug" | cut -d/ -f1)
repo=$(echo "$repo_slug" | cut -d/ -f2)

if [ -z "$owner" ] || [ -z "$repo" ]; then
  die "Could not parse owner/repo from remote URL: $remote_url"
fi

log_info "Configuring github.com/$owner/$repo"

# --- Verify gh auth ---------------------------------------------------------
if ! gh auth status >/dev/null 2>&1; then
  die "gh CLI not authenticated. Run \`gh auth login\` first."
fi

# --- Repo-level settings ----------------------------------------------------
log_step "Applying repo-level settings"
gh api -X PATCH "repos/$owner/$repo" \
  -f default_branch=main \
  -F allow_squash_merge=true \
  -F allow_merge_commit=false \
  -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true \
  -F has_issues=true \
  -F has_projects=false \
  -F has_wiki=false \
  -F has_discussions=false \
  >/dev/null
log_ok "Repo settings applied"

# --- Branch protection on main ----------------------------------------------
log_step "Applying branch protection on main"

# Required status checks — names match the `name:` of each ci.yml job.
read -r -d '' protection_payload <<'JSON' || true
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "Lint",
      "Typecheck",
      "Unit tests",
      "Build",
      "E2E (mobile)",
      "E2E (tablet)",
      "E2E (desktop)",
      "E2E (desktop-dark)",
      "E2E (desktop-reduced-motion)",
      "Analyze javascript-typescript"
    ]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1,
    "require_last_push_approval": true
  },
  "required_linear_history": true,
  "required_signatures": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "restrictions": null
}
JSON

echo "$protection_payload" | gh api -X PUT "repos/$owner/$repo/branches/main/protection" \
  -H 'Accept: application/vnd.github+json' \
  --input - >/dev/null
log_ok "Branch protection applied"

# --- Summary + secrets reminder ---------------------------------------------
echo
log_step "Done"
log_dim "  Remember to set these secrets via \`gh secret set\`:"
log_dim "    - VERCEL_TOKEN              (if you want CI to deploy preview URLs)"
log_dim "    - NUXT_PUBLIC_GTAG_ID       (GA4 measurement ID)"
log_dim ""
log_dim "  Review settings in the GitHub UI:"
log_dim "    https://github.com/$owner/$repo/settings/branches"
