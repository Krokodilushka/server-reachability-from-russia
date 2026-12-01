#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ ! -f "$HOME/.codex/auth.json" || ! -r "$HOME/.codex/auth.json" ]]; then
  printf '%s\n' 'Dev Container requires readable file-backed Codex authentication in ~/.codex/auth.json.' >&2
  exit 1
fi

if [[ ! -d "$HOME/.codex/skills" || ! -d "$HOME/.skills-manager/skills" ]]; then
  printf '%s\n' 'Dev Container requires ~/.codex/skills and its shared targets in ~/.skills-manager/skills.' >&2
  exit 1
fi

umask 077
mkdir -p -- "$project_dir/.data/codex"
docker compose --project-directory "$project_dir" -f "$project_dir/compose.dev.yaml" config -q
