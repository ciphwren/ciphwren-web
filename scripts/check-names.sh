#!/usr/bin/env bash
# Naming check: no links to EteSync's hosted services (the etesync and etebase .com domains and their subdomains).
# EteSync is allowed only as attribution (copyright, the README fork notice, github.com/etesync/...,
# changelog history). Deliberate exceptions go in .names-allow as "path:regex" lines.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2

pattern='(^|[^a-z0-9.-])([a-z0-9-]+\.)*(etesync|etebase)\.com'
allow=()
if [ -f .names-allow ]; then
  while IFS= read -r line; do
    case "$line" in ''|'#'*) continue ;; esac
    allow+=("$line")
  done < .names-allow
fi

hits=0
# Regular files only (mode 100644/100755); submodules (160000) and symlinks are skipped
while IFS= read -r -d '' entry; do
  mode="${entry%% *}"
  file="${entry#*$'\t'}"
  case "$mode" in 100*) ;; *) continue ;; esac
  case "$file" in
    ChangeLog*|*/ChangeLog*|CHANGELOG*|*/CHANGELOG*|LICENSE*|*/LICENSE*|*.lock|package-lock.json|*/package-lock.json|changelogs/*|*/changelogs/*) continue ;;
  esac
  [ -f "$file" ] || continue
  while IFS= read -r hit; do
    lineno="${hit%%:*}"
    text="${hit#*:}"
    skip=0
    for rule in "${allow[@]+"${allow[@]}"}"; do
      if [ "${rule%%:*}" = "$file" ] && printf '%s\n' "$text" | grep -qE -- "${rule#*:}"; then
        skip=1
        break
      fi
    done
    [ "$skip" = 1 ] && continue
    printf '%s:%s: %s\n' "$file" "$lineno" "$text"
    hits=$((hits + 1))
  done < <(grep -nIiE -- "$pattern" "$file" 2>/dev/null)
done < <(git ls-files -sz | sed -z 's/^\([0-9]*\) [0-9a-f]* [0-9]*\t/\1 \t/')

if [ "$hits" -gt 0 ]; then
  echo "Naming check: $hits link(s) to EteSync's hosted services. EteSync is allowed only as attribution; fix the link or add a path:regex line to .names-allow." >&2
  exit 1
fi
echo "Naming check: ok"
