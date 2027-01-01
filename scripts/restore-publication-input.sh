#!/usr/bin/env bash
set -euo pipefail
case "$1/$2" in
  official-brand-discovery/discovery|official-formula-review/formula) ;;
  *) exit 2 ;;
esac
# A successful collection may only have produced one of the two artifacts.
# Accept the newest successful run carrying this artifact within 24 hours.
since=$(date -u -d '24 hours ago' +%s)
runs=$(gh run list --workflow brand-discovery-watch.yml --branch main --status success --limit 30 --json databaseId,updatedAt --jq '.[] | [.databaseId,.updatedAt] | @tsv')
while read -r id updated; do
  [[ "$id" =~ ^[0-9]+$ ]] || continue
  if [[ $(date -u -d "$updated" +%s) -lt $since ]]; then continue; fi
  if [[ "$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$id/artifacts" --jq ".artifacts | any(.name == \"$1\" and .expired == false)")" != true ]]; then continue; fi
  tmp=$(mktemp -d "${RUNNER_TEMP:-/tmp}/publication-input.XXXXXX")
  if ! gh run download "$id" --name "$1" --dir "$tmp"; then continue; fi
  if ! node - "$tmp/$1.json" "$1" <<'NODE'
const fs=require('node:fs');
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const valid=process.argv[3]==='official-brand-discovery'
  ? data.market==='KR' && data.provenance==='official_listing_identity_only' && Array.isArray(data.products)
  : data.scope==='ingredient_signals_pending_product_fit_review' && data.products &&
    typeof data.products==='object' && !Array.isArray(data.products);
if (!valid) process.exit(1);
NODE
  then
    echo "::warning::Skipping invalid $1 from $id"
    continue
  fi
  mkdir -p "$2"
  mv "$tmp/$1.json" "$2/$1.json"
  if [[ -n "${GITHUB_OUTPUT:-}" ]]; then printf 'run=%s\n' "$id" >> "$GITHUB_OUTPUT"; fi
  echo "Restored $1 from $id ($updated)"
  exit 0
done <<< "$runs"
echo "::warning::No recent successful $1 artifact"
exit 1
