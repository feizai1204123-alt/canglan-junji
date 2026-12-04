#!/usr/bin/env bash
# 把 release/ 发布到 GitHub Pages（gh-pages 分支），并把源码备份推到 main。
# 用法：./deploy.sh            # 先重新构建，再发布
#       ./deploy.sh --no-build # 直接发布现有 release/
# 需要：box 上 `gh auth status` 已登录 feizai1204123-alt（权限 repo）。
set -euo pipefail
cd "$(dirname "$0")"
REPO=feizai1204123-alt/canglan-junji
URL=https://feizai1204123-alt.github.io/canglan-junji/

if [ "${1:-}" != "--no-build" ]; then
  python3 patch_core.py && node build.mjs
fi
[ -f release/index.html ] || { echo "release/index.html 不存在"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "gh 未登录"; exit 1; }
STAMP=$(date '+%Y-%m-%d %H:%M %Z')
BUILD=$(grep -o 'playtest-[0-9.]*' src/modules/config.js | head -1 || true)

# 1) 网站：gh-pages 分支只含 release/ 的内容（单个提交，强制覆盖）
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/site" && tar -C release --exclude=README.md -cf - . | tar -C "$T/site" -xf -
touch "$T/site/.nojekyll"
git -C "$T/site" init -q -b gh-pages
git -C "$T/site" add -A
git -C "$T/site" -c user.name="canglan-deploy" -c user.email="deploy@users.noreply.github.com" commit -q -m "deploy $BUILD $STAMP"
git -C "$T/site" push -q -f "https://github.com/$REPO.git" gh-pages

# 2) 源码备份：main 分支（排除 node_modules、截图、调试产物）
mkdir -p "$T/src"
tar --exclude=./node_modules --exclude=./shots --exclude=./release --exclude=.bundle.debug.js --exclude='*.pyc' --exclude=__pycache__ -cf - . | tar -C "$T/src" -xf -
git -C "$T/src" init -q -b main
git -C "$T/src" add -A
git -C "$T/src" -c user.name="canglan-deploy" -c user.email="deploy@users.noreply.github.com" commit -q -m "source $BUILD $STAMP"
git -C "$T/src" push -q -f "https://github.com/$REPO.git" main

# 3) 首次需要开启 Pages（已开启则忽略）
gh api -X POST "repos/$REPO/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' >/dev/null 2>&1 || true
echo "已发布：$URL （Pages 构建通常 1 分钟内生效）"
