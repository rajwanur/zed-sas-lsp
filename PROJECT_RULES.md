# PROJECT_RULES.md — GSD Canonical Rules

> **Single Source of Truth** for the Get Shit Done methodology.
> 
> Model-agnostic. All adapters and extensions reference this file.

---

## Core Protocol

**SPEC → PLAN → EXECUTE → VERIFY → COMMIT**

1. **SPEC**: Define requirements in `.gsd/SPEC.md` until status is `FINALIZED`
2. **PLAN**: Decompose into phases in `.gsd/ROADMAP.md`, then detailed plans
3. **EXECUTE**: Implement with atomic commits per task
4. **VERIFY**: Prove completion with empirical evidence
5. **COMMIT**: One task = one commit, message format: `type(scope): description`

**Planning Lock**: No implementation code until SPEC.md contains "Status: FINALIZED".

---

## Proof Requirements

Every change requires verification evidence:

| Change Type | Required Proof |
|-------------|----------------|
| API endpoint | curl/HTTP response |
| UI change | Screenshot |
| Build/compile | Command output |
| Test | Test runner output |
| Config | Verification command |

**Never accept**: "It looks correct", "This should work", "I've done similar before".

**Always require**: Captured output, screenshot, or test result.

---

## Search-First Discipline

**Before reading any file completely:**

1. **Search first** — Use grep, ripgrep, or IDE search to find relevant snippets
2. **Evaluate snippets** — Determine if full file read is justified
3. **Targeted reads** — Only read specific line ranges when needed

**Benefits:**
- Reduces context pollution
- Faster understanding of large codebases
- Prevents reading irrelevant code

**Anti-pattern**: Reading entire files "to understand the context" without searching first.

---

## Wave Execution

Plans are grouped into **waves** based on dependencies:

| Wave | Characteristic | Execution |
|------|----------------|-----------|
| 1 | Foundation tasks, no dependencies | Run in parallel |
| 2 | Depends on Wave 1 | Wait for Wave 1, then parallel |
| 3 | Depends on Wave 2 | Wait for Wave 2, then parallel |

**Wave Completion Protocol:**
1. All tasks in wave verified
2. State snapshot created
3. Commit all wave work
4. Update STATE.md with position

---

## State Snapshots

At the end of each wave or significant work block, create a state snapshot:

```markdown
## Wave N Summary

**Objective:** {what this wave aimed to accomplish}

**Changes:**
- {change 1}
- {change 2}

**Files Touched:**
- {file1}
- {file2}

**Verification:**
- {command}: {result}

**Risks/Debt:**
- {any concerns}

**Next Wave TODO:**
- {item 1}
- {item 2}
```

---

## Model Independence

**Absolute Rule**: No rule, workflow, or skill may require a specific model provider.

**Allowed:**
- Optional adapters with provider-specific enhancements
- Capability-based recommendations (e.g., "use a reasoning model for planning")
- Examples mentioning specific models as illustrations

**Forbidden:**
- Hard dependencies on provider features
- Breaking behavior when a specific model is unavailable
- Duplicating canonical rules in adapters

**Adapter Pattern:**
```
adapters/
├── CLAUDE.md    # Optional Claude enhancements
├── GEMINI.md    # Optional Gemini enhancements
└── GPT_OSS.md   # Optional GPT/OSS enhancements
```

Each adapter must begin with:
> "Everything in this file is optional. For canonical rules, see PROJECT_RULES.md."

---

## Commit Conventions

**Format:**
```
type(scope): description
```

**Types:**
| Type | Usage |
|------|-------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `refactor` | Code restructure (no behavior change) |
| `test` | Adding/updating tests |
| `chore` | Maintenance, dependencies |

**Rules:**
- One task = one commit
- Verify before commit
- Scope = phase number for phase work (e.g., `feat(phase-1): ...`)

---

## Repository Structure

```
PROJECT_RULES.md          # ← This file (canonical rules)
GSD-STYLE.md              # Style and conventions

.agent/
└── workflows/            # Slash commands (/plan, /execute, etc.)

.agents/
└── skills/               # Agent specializations (Agent Skills standard)

.gemini/                  # Gemini-specific configuration
.gsd/                     # Project state and artifacts
├── SPEC.md               # Requirements (must be FINALIZED)
├── ROADMAP.md            # Phases and progress
├── STATE.md              # Session memory
├── templates/            # Document templates
└── examples/             # Usage examples

adapters/                 # Optional model-specific enhancements
docs/                     # Operational documentation
scripts/                  # Utility scripts
```

---

## Extension Grammar Rollout Procedure

> **When to use:** After any change to the tree-sitter grammar (`D:/Work/tree-sitter-sas/grammar.js`) or the highlight queries (`languages/sas/highlights.scm`), these steps must be followed to make the change visible in Zed. Skipping steps causes silent failures — stale caches, un-recompiled grammars, or "Invalid node type" query errors that disable highlighting entirely.

There are **two grammar surfaces** in this extension, and both must be updated:

1. **LSP-server-side grammar** — `lsp-server/grammars/tree-sitter-sas.wasm`. The Node LSP server loads this for diagnostics, completion, navigation.
2. **Editor-side grammar** — compiled by Zed from the GitHub repo at the commit pinned in `extension.toml`. Zed uses this for syntax highlighting and bracket matching.

Both must point at the same grammar commit, or highlighting and LSP behavior will diverge.

### Source of truth & build environment (Windows)

There are **two grammar source trees** — editing the wrong one silently no-ops:

| Path | Role | Edit it? |
|------|------|----------|
| `D:/Work/tree-sitter-sas/` | **Canonical git repo**, source of truth. Pushed to `github.com/rajwanur/tree-sitter-sas`. The `extension.toml` pin points at a commit here. | ✅ Make grammar changes here |
| `D:/Work/MIC/grammars/sas/` | Checked-in mirror at the pinned commit (read-only convenience copy). Zed does **not** build from this. | ❌ Don't edit — re-syncs on pin bump |
| `D:/Work/MIC/lsp-server/grammars/tree-sitter-sas.wasm` | Compiled runtime WASM (LSP surface). | ❌ Rebuild, don't hand-edit |
| `D:/Work/MIC/grammars/sas.wasm` | Zed's build cache (editor surface). Gitignored. | ❌ Delete to force recompile |

> **Always edit the canonical repo** (`D:/Work/tree-sitter-sas/grammar.js`), then regenerate + rebuild + push. The in-MIC mirror exists only so the pinned commit's source is browsable in the working tree.

**Confirmed build tools on this machine:**
- `cl.exe` (MSVC) is **NOT available** — native `tree-sitter parse`/`test` fail with "program not found".
- `gcc` **IS** available at `/c/ProgramData/mingw64/mingw64/bin/gcc` → run native steps with `CC=gcc`.
- `npx tree-sitter build --wasm` needs **no C compiler** — it uses wasi-sdk (auto-downloaded). This is the reliable path; the WASM build is not blocked by the missing `cl.exe`.

### Step-by-step

```bash
# 1. Rebuild the WASM from the grammar source (canonical repo)
cd D:/Work/tree-sitter-sas
npx tree-sitter generate        # regenerate src/parser.c, node-types.json
CC=gcc npx tree-sitter test     # verify corpus passes (cl.exe absent on this machine)
npx tree-sitter build --wasm    # produces tree-sitter-sas.wasm (no C compiler needed)

# 2. Copy the WASM into MIC (LSP-server-side grammar)
cp tree-sitter-sas.wasm D:/Work/MIC/lsp-server/grammars/tree-sitter-sas.wasm

# 3. Push the grammar repo to GitHub (so the pinned commit is fetchable)
git push origin main
# Capture the new HEAD hash:
NEW_HASH=$(git rev-parse HEAD)

# 4. Bump the extension.toml grammar pin (editor-side grammar)
# Edit D:/Work/MIC/extension.toml, set:
#   commit = "<NEW_HASH>"
# under [grammars.sas]

# 5. Clear Zed's stale compiled grammar cache (forces recompile)
rm -f D:/Work/MIC/grammars/sas.wasm
# This file is gitignored and is the build cache Zed reuses. Without
# clearing it, Zed logs "skipping compilation ... up to date" and keeps
# the OLD grammar, which causes "Invalid node type" query errors if the
# highlights.scm references nodes that only exist in the new grammar.

# 5.5 Reset the throwaway grammar clone to the new pin (prevents the
# "Your local changes would be overwritten by checkout" install failure).
# D:/Work/MIC/grammars/sas/ is a standalone clone of the upstream repo at
# the pinned commit -- NOT tracked by MIC, NOT a submodule. Zed does a
# `git checkout <pin>` inside it during install; any local edits there
# (e.g. from editing grammar.js in the wrong tree) block that checkout.
# Since the canonical source of truth is D:/Work/tree-sitter-sas (pushed
# in step 3), the in-MIC clone is always safe to hard-reset.
git -C D:/Work/MIC/grammars/sas checkout -- .
git -C D:/Work/MIC/grammars/sas clean -fd
git -C D:/Work/MIC/grammars/sas checkout <NEW_HASH>
# Sanity check: must print nothing (clean tree at the pin).
git -C D:/Work/MIC/grammars/sas status --porcelain

# 6. In Zed: REINSTALL (not reload) the dev extension
#   Command palette -> "zed: install dev extension" -> select D:/Work/MIC
# Only a full reinstall triggers grammar clone+compile. A reload does NOT.
```

### Verification

**Corpus baseline:** `CC=gcc npx tree-sitter test` should report **172/173 parses**. The single known failure — `macro_language` → "Nested macro definition + call (G-03 Phase 1)" — is **pre-existing** (fails on every commit since `f62d302` and contains no macro keywords relevant to recent changes). Do not re-investigate it unless *that specific* nested-`%macro`/`%mend` parse regresses. If you see a *different* failure count, that's the regression to chase.

After reinstall, check the Zed log (`%LocalAppData%/Zed/logs/Zed.log`) for:

```
INFO  [extension::extension_builder] compiling grammar sas for extension D:\Work\MIC
INFO  [extension::extension_builder] checking out sas parser
INFO  [extension::extension_builder] compiling sas parser       <-- must NOT say "skipping"
INFO  [extension::extension_builder] compiled grammar sas
```

If you see `skipping compilation of sas parser because the existing compiled grammar is up to date`, Step 5 was missed — the stale `grammars/sas.wasm` is still present.

**Failure mode to watch for:** a single bad reference in `highlights.scm` (e.g. a node type that doesn't exist in the compiled grammar) causes Zed to log `Error loading highlights query` / `Invalid node type "X"` and **disable the entire SAS language** — no highlighting, no LSP, nothing. The whole language fails on one query error, not just the bad rule.

### Troubleshooting: "failed to compile grammar 'sas'"

When the Zed UI shows `Failed to install dev extension: failed to compile grammar 'sas'`, the cause is **not** necessarily a grammar bug — read `Zed.log` to find which one:

| `Zed.log` signature | Root cause | Fix |
|---------------------|-----------|-----|
| `failed to checkout revision <hash> ... Your local changes to the following files would be overwritten by checkout: grammar.js` | The throwaway clone `D:/Work/MIC/grammars/sas/` has uncommitted local edits (e.g. grammar.js was edited in the wrong tree). Zed does `git checkout <pin>` inside that clone and git refuses. | Step 5.5 above: `git -C D:/Work/MIC/grammars/sas checkout -- . && git -C D:/Work/MIC/grammars/sas clean -fd` then re-checkout the pin. That clone mirrors the upstream pin, so discarding its local edits is always safe. |
| `skipping compilation of sas parser because the existing compiled grammar is up to date` | Stale `grammars/sas.wasm` cache (Step 5 missed). | `rm -f D:/Work/MIC/grammars/sas.wasm`, then reinstall. |
| `Error loading highlights query` / `Invalid node type "X"` | `highlights.scm` (or another `.scm`) references a node/token that doesn't exist in the compiled grammar — usually a pin mismatch or a typo. | Confirm the pin in `extension.toml` is the commit that introduced node `X`; validate the query compiles (see "Faster query validation" under Highlights query rules). |
| A C-compiler error during `compiling sas parser` | Genuine grammar source error. | Reproduce with `CC=gcc npx tree-sitter test` in the canonical repo; fix and re-run the whole rollout. |

**Key insight:** `D:/Work/MIC/grammars/sas/` is a throwaway clone of the upstream repo, reset to the pinned commit on every install. Never edit grammar source there — always use `D:/Work/tree-sitter-sas/` (the canonical repo). Local edits in the throwaway clone silently accumulate and only surface as install failures, with an error message that doesn't name the real cause.

### Highlights query rules

When adding keyword highlighting to `languages/sas/highlights.scm`:

- **Prefer keyword literals** (`"var" @keyword`) over node-type captures (`(means_var_statement) @keyword`). Due to GLR conflict resolution, statements like `var` may parse as `tabulate_var_statement`, and `histogram` as `sgplot_histogram_statement` — node-type keying wouldn't fire. The keyword token is always present regardless of which statement rule wins.
- **Verify new node types exist** before referencing them. Check with: `node -e "const j=require('./src/node-types.json'); console.log(j.some(e=>e.type==='X'&&e.named===false))"` in the grammar repo after `tree-sitter generate`. Anonymous keyword types have `"named": false`.
- **Validate the query compiles** with the tree-sitter highlighter before rolling out: copy `highlights.scm` into `D:/Work/tree-sitter-sas/queries/` and run `npx tree-sitter highlight <sample.sas>`. ANSI-colored output = captures fired.
- **Faster query validation (no Zed round-trip):** load the rebuilt WASM via `web-tree-sitter` and construct a `Query` from the `.scm` — it **throws** on any unknown node type, catching the "disables the whole language" failure before reinstall. Run a `Query.captures()` pass over a macro-heavy sample and print captures whose node text starts with `%` to confirm each keyword token maps to the intended capture name. (Snippet lives in session history; the key API is `{ Parser, Language, Query }` from `web-tree-sitter`, WASM at `lsp-server/grammars/tree-sitter-sas.wasm`.)
- **Container vs. token precedence:** Zed resolves overlapping captures **last-wins** (entries later in the file win at overlapping ranges). This is how to make individual keyword tokens stand out from a tinted container — e.g. `(macro_definition) @preproc` tints the whole block, then `"%do" @keyword` placed *later* overrides `@preproc` at the `%do` token's exact range. Put token-level literal captures **after** container captures in the file. (Applied: macro keywords `%do %if %mend …` and macro functions `%sysfunc %scan …`.)

---

## Context Management

**Context Quality Thresholds:**

| Usage | Quality |
|-------|---------|
| 0-30% | **PEAK** — Comprehensive, thorough work |
| 30-50% | **GOOD** — Solid, confident output |
| 50-70% | **DEGRADING** — Efficiency mode |
| 70%+ | **POOR** — Rushed, incomplete |

**Context Hygiene Rules:**
- Keep plans under 50% context usage
- Fresh context for each plan execution
- After 3 debugging failures → state dump → fresh session
- STATE.md = memory across sessions

---

## Token Efficiency Rules

**Goal:** Minimize token consumption while maintaining output quality.

### Loading Rules

| Action | Rule |
|--------|------|
| Before reading file | Search first (grep, ripgrep) |
| File >200 lines | Use outline, not full file |
| File already understood | Reference summary, don't reload |
| >5 files needed | Stop, reconsider approach |

### Budget Thresholds

| Usage | Action Required |
|-------|-----------------|
| 0-50% | Proceed normally |
| 50-70% | Switch to outline mode, compress context |
| 70%+ | State dump required, recommend fresh session |

### Compression Protocol

After understanding a file:
1. Create summary in STATE.md or task notes
2. Reference summary instead of re-reading
3. Only reload specific sections if needed

### Per-Wave Efficiency

- Start each wave with minimal context
- Load files just-in-time (when task requires)
- Compress/summarize before moving to next wave
- Document token usage in state snapshots (optional)

**Anti-patterns:**
- Loading files "just in case"
- Re-reading files already understood
- Full file reads when snippets suffice
- Ignoring budget warnings

---

## Quick Reference

```
Before coding    → SPEC.md must be FINALIZED
Before file read → Search first, then targeted read
After each task  → Commit + update STATE.md
After each wave  → State snapshot
After 3 failures → State dump + fresh session
Before "Done"    → Empirical proof captured
```

---

*GSD Methodology — Model-Agnostic Edition*
*Reference implementation for multi-LLM environments*
