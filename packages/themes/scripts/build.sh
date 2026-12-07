#!/usr/bin/env bash

set -Eeuo pipefail

# Always run from the package root regardless of where the script is invoked from
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PACKAGE_DIR}"

# Clean and prepare output directories
rimraf dist || true
mkdir -p dist dist/themes

# Build base styles
postcss src/base.css -o dist/base.css

# Copy theme css files. They don't need postcss processing
cp -a src/themes/. dist/themes/

# Copy types
cp src/types.d.ts dist/types.d.ts

# Docs for AI agents, versioned with the package (see tools/llms/build.mts)
node ../../tools/llms/build.mts dist/llms
