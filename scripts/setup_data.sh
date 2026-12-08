#!/usr/bin/env bash
# Reproducible data setup script for ImpotsLean.
# Clones all 7 official Tricoteuses French tax code repositories into data/
# using --filter=blob:none for the main Code général des impôts (CGI) repository
# so a fresh machine can reproduce the entire corpus in <30 seconds.
# Already-cloned repositories are skipped cleanly.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DATA_DIR="${PROJECT_ROOT}/data"
BASE_URL="https://git.tricoteuses.fr/codes"

# All 8 official Tricoteuses French fiscal & social-security code repositories
REPOS=(
  "code_general_des_impots"
  "code_general_des_impots_annexe_i"
  "code_general_des_impots_annexe_ii"
  "code_general_des_impots_annexe_iii"
  "code_general_des_impots_annexe_iv"
  "livre_des_procedures_fiscales"
  "code_des_impositions_sur_les_biens_et_services"
  "code_de_la_securite_sociale"
)

if ! command -v git >/dev/null 2>&1; then
  echo "ERROR: git is required but not installed." >&2
  exit 1
fi

mkdir -p "${DATA_DIR}"

echo "=== ImpotsLean Corpus Setup ==="
echo "Target directory: ${DATA_DIR}"
echo "Repositories:     ${#REPOS[@]} official Tricoteuses French tax codes"
echo ""

cloned_count=0
skipped_count=0
start_ts="$(date +%s)"

for repo in "${REPOS[@]}"; do
  target="${DATA_DIR}/${repo}"
  url="${BASE_URL}/${repo}.git"

  if [[ -d "${target}/.git" ]]; then
    echo "[SKIP]  ${repo} (already cloned)"
    skipped_count=$((skipped_count + 1))
    continue
  fi

  if [[ -e "${target}" ]]; then
    echo "ERROR: ${target} exists but is not a git repository; remove it and retry." >&2
    exit 1
  fi

  if [[ "${repo}" == "code_general_des_impots" || "${repo}" == "code_de_la_securite_sociale" ]]; then
    echo "[CLONE] ${repo} (--filter=blob:none)..."
    git clone --filter=blob:none --quiet "${url}" "${target}"
  else
    echo "[CLONE] ${repo}..."
    git clone --quiet "${url}" "${target}"
  fi
  cloned_count=$((cloned_count + 1))
done

end_ts="$(date +%s)"
elapsed=$((end_ts - start_ts))

echo ""
echo "=== Setup Complete in ${elapsed}s ==="
echo "Cloned: ${cloned_count} | Skipped: ${skipped_count} | Total: ${#REPOS[@]}"
