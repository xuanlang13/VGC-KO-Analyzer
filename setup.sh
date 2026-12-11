#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
ROOT="$PWD"
ENGINE_REF=e47f4745ce51d1c562af977101a4841cdecf9479
LOCALE_REF=09278b3186ee198ad1585ea739d7eb17a931238f
mkdir -p vendor data/locales
# Keep sources and compiled files in this project. Reuse successfully fetched repositories.
checkout() {
  local dest="$1" url="$2" ref="$3"
  if [[ ! -d "$dest/.git" ]]; then
    mkdir -p "$dest"
    git -C "$dest" init -q
    git -C "$dest" remote add origin "$url"
  fi
  if ! git -C "$dest" cat-file -e "$ref^{commit}" 2>/dev/null; then
    git -C "$dest" fetch --depth 1 origin "$ref"
  fi
  git -C "$dest" checkout -q --detach "$ref"
  [[ "$(git -C "$dest" rev-parse HEAD)" == "$ref" ]]
}
echo '[1/4] 获取 M-D 伤害引擎'
checkout "$ROOT/vendor/damage-calc-source" https://github.com/smogon/damage-calc.git "$ENGINE_REF"
if [[ ! -f "$ROOT/vendor/damage-calc-source/calc/dist/index.js" || ! -f "$ROOT/vendor/damage-calc-source/calc/dist/.ko-engine-ref" || "$(cat "$ROOT/vendor/damage-calc-source/calc/dist/.ko-engine-ref")" != "$ENGINE_REF" ]]; then
  (cd "$ROOT/vendor/damage-calc-source/calc"; npm install --ignore-scripts --include=dev --no-audit --no-fund; npm run compile; printf '%s\n' "$ENGINE_REF" > dist/.ko-engine-ref)
fi
echo '[2/4] 获取完整中文词库'
checkout "$ROOT/vendor/locale-source" https://github.com/radiantwf/vgc-damage-calc.git "$LOCALE_REF"
for kind in pokemon move item ability nature type; do
  cp "$ROOT/vendor/locale-source/public/locales/zh/pokemon/$kind.zh.json" "$ROOT/data/locales/$kind.json"
done
echo '[3/4] 安装拼音检索依赖'
npm install --ignore-scripts --no-audit --no-fund
echo '[4/4] 获取首份本地环境快照并核验'
node fetch-meta.mjs
npm run verify
