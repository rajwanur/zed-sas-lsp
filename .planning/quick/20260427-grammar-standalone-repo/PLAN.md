---
slug: grammar-standalone-repo
status: pending
created: 2026-04-27
---

# Create clean standalone tree-sitter-sas grammar repo

## Description
Extract the grammar from tree-sitter-sas/ subdirectory into a standalone git repo at D:/Work/tree-sitter-sas, ready to push to GitHub. Fix the root cause of "failed to compile grammar 'sas'" Zed error.

## Source Directory
D:/Work/MIC/tree-sitter-sas/

## Target Directory
D:/Work/tree-sitter-sas/

## Tasks

### T1: Create standalone repo structure
- Create D:/Work/tree-sitter-sas/ directory
- Copy grammar files (grammar.js, src/, tree-sitter.json, package.json, Cargo.toml, binding.gyp, queries/, test/)
- Do NOT copy: tree-sitter-sas.wasm, test_error.sas (MIC project artifacts)
- Add proper .gitignore

### T2: Generate missing Rust bindings
bindings/rust/ is empty but Cargo.toml references it. Create:
- bindings/rust/build.rs - standard tree-sitter build script
- bindings/rust/lib.rs - standard tree-sitter Rust language binding

### T3: Generate missing Node bindings
bindings/node/ is empty but binding.gyp references it. Create:
- bindings/node/binding.cc - standard tree-sitter Node C++ binding
- bindings/node/index.js - standard tree-sitter Node JS entry point

### T4: Add README.md for the grammar repo
Brief README explaining what tree-sitter-sas is.

### T5: Initialize git repo and commit
- git init, add all files, initial commit
- Print the commit SHA so we can update extension.toml
