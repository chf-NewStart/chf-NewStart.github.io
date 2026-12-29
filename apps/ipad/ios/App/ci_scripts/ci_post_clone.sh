#!/bin/sh
set -eu

# Xcode Cloud runs this before resolving the local Swift package references.
# node_modules and the native web bundle are generated, not stored in Git.
script_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
app_dir="$(CDPATH= cd -- "$script_dir/../../.." && pwd)"
cd "$app_dir"

stage='runtime check'
trap 'status=$?; if [ "$status" -ne 0 ]; then echo "Phloem: $stage failed (exit $status)" >&2; fi' EXIT

step() {
  stage=$1
  echo "Phloem: $stage"
}

# A binary on PATH may be unusable (for example, a missing dynamic library).
# Exercise npm as well as Node before committing to the runner's toolchain.
check_runtime() {
  command -v node && command -v npm &&
    node -e 'console.log(process.version); process.exitCode = Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1' &&
    npm --version
}

step 'checking Node.js 22+ and npm'
check_runtime || {
  status=$?
  if ! command -v brew >/dev/null 2>&1; then
    echo 'Phloem needs working Node.js 22+ and npm. Homebrew is unavailable.' >&2
    exit "$status"
  fi
  step "installing Homebrew node@22 after runtime check exited $status"
  export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
  brew install node@22
  prefix="$(brew --prefix node@22)"
  export PATH="$prefix/bin:$PATH"
  step 'checking Homebrew Node.js and npm'
  check_runtime
}

require_file() {
  if [ ! -f "$1" ]; then
    echo "Phloem: missing $app_dir/$1" >&2
    exit 1
  fi
}

step 'installing locked dependencies'
npm ci --include=dev --no-audit --no-fund
require_file node_modules/@capacitor/browser/Package.swift
step 'running iPad tests'
npm test
step 'building the reader and syncing iOS'
npm run ios:sync

step 'checking generated Xcode inputs'
require_file node_modules/@capacitor/browser/Package.swift
require_file ios/App/App/public/reading.js
require_file ios/App/App/capacitor.config.json
