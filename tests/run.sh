#!/usr/bin/env bash
# Uso: tests/run.sh tests/ida.test.ts   (compila a CommonJS en un directorio temporal y ejecuta con node)
set -e
OUT=${TMPDIR:-/tmp}/vela-tests; rm -rf "$OUT"
npx tsc --ignoreConfig --module commonjs --target es2020 --outDir "$OUT" --skipLibCheck --rootDir . --types node "$1" >/dev/null || true
node "$OUT/${1%.ts}.js" "${@:2}"
