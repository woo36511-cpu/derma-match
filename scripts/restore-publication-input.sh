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
  gh run download "$id" --name "$1" --dir "$2"
  test -s "$2/$1.json"
  echo "Restored $1 from $id ($updated)"
  exit 0
done <<< "$runs"
echo "::warning::No recent successful $1 artifact"
exit 1
