#!/usr/bin/env bash
# Pre-release validation gate: lint, format check, type-check, component tests, library
# build, built-package smoke test, Storybook build, and the
# axe accessibility check of every story.
#
# `make release` runs this before it changes anything, so a broken build fails
# locally instead of after a tag has been pushed. CI runs the same script with
# --skip-a11y and runs the accessibility check in shards of its own.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

echo "release-checks: release script tests"
bash scripts/test-release.sh >/dev/null
echo "release-checks: lint"
npm run lint
echo "release-checks: format"
npm run format:check
echo "release-checks: type-check"
npm run typecheck
echo "release-checks: component tests"
npm test
echo "release-checks: library build"
npm run build
echo "release-checks: built-package smoke test"
node scripts/smoke-dist.mjs
echo "release-checks: Storybook build"
npm run build-storybook
if [[ "${1:-}" != "--skip-a11y" ]]; then
  echo "release-checks: accessibility (axe on every story)"
  node scripts/a11y.mjs
  node scripts/alignment.mjs
fi

echo "release-checks: all checks passed"
