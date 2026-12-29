#!/usr/bin/env bash
# Exits 0 only when a successful CI run tested exactly the git tree of <commit> (default HEAD), found through the pull
# request(s) the commit came from. Prints one line saying why. Any error exits non-zero, so the caller's checks run.
set -Eeuo pipefail

trap 'echo "ci-green-for-tree: cannot decide (git or GitHub API error, line $LINENO)" >&2' ERR
no() { echo "ci-green-for-tree: $*" >&2; exit 1; }

sha=$(git rev-parse --verify "${1:-HEAD}^{commit}")
tree=$(git rev-parse --verify "$sha^{tree}")
repo="${GH_REPO:-${GITHUB_REPOSITORY:-}}"
[ -n "$repo" ] || repo='{owner}/{repo}'

pulls=$(gh api "repos/$repo/commits/$sha/pulls" --jq '.[] | "\(.number) \(.head.sha)"')
[ -n "$pulls" ] || no "no pull request is associated with ${sha:0:12}"

why=""
while read -r number head; do
  # The latest CI run on the head decides; a re-run that failed overrides an earlier pass.
  run=$(gh api "repos/$repo/actions/runs?head_sha=$head&per_page=100" \
    --jq '[.workflow_runs[] | select(.path == ".github/workflows/ci.yml")] | sort_by(.created_at) | .[-1] | if . == null then "none - -" else "\(.conclusion // .status) \(.html_url) \(.id)" end')
  read -r state url id <<<"$run"
  if [ "$state" != success ]; then
    why+="; PR #$number CI is $state"
    continue
  fi
  # CI tests the merge with main, not the head, and records that tree as an artifact name.
  tested=$(gh api "repos/$repo/actions/runs/$id/artifacts?name=tested-tree-$tree" --jq .total_count)
  if [ "$tested" -gt 0 ]; then
    echo "ci-green-for-tree: tree ${tree:0:12} passed CI on PR #$number ($url)"
    exit 0
  fi
  why+="; PR #$number CI passed on a different tree"
done <<<"$pulls"
no "no passing CI run for tree ${tree:0:12}${why}"
