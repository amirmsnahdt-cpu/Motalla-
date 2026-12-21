#!/usr/bin/env bash
# نسخه‌ها و هش‌ها از انتشار رسمی هر ابزار گرفته شده‌اند.
set -euo pipefail
dir="$RUNNER_TEMP/motalla-tools"
mkdir -p "$dir"
cd "$dir"
fetch_tool() {
  local asset="$1" digest="$2" executable="$3"
  curl -fsSL --retry 2 --max-time 120 "https://github.com/$asset" -o tool.tar.gz
  echo "$digest  tool.tar.gz" | sha256sum --check -
  tar -xzf tool.tar.gz --no-same-owner --strip-components="$(awk -F/ '{print NF-1}' <<<"$executable")" "$executable"
}
fetch_tool grafana/k6/releases/download/v1.4.2/k6-v1.4.2-linux-amd64.tar.gz \
  c827501f510265db9c3313e4164d2585a97c7a3485ed440b93f7b1cfe6facd28 k6-v1.4.2-linux-amd64/k6
fetch_tool gitleaks/gitleaks/releases/download/v8.24.3/gitleaks_8.24.3_linux_x64.tar.gz \
  9991e0b2903da4c8f6122b5c3186448b927a5da4deef1fe45271c3793f4ee29c gitleaks
fetch_tool rhysd/actionlint/releases/download/v1.7.7/actionlint_1.7.7_linux_amd64.tar.gz \
  023070a287cd8cccd71515fedc843f1985bf96c436b7effaecce67290e7e0757 actionlint
echo "$dir" >> "$GITHUB_PATH"
