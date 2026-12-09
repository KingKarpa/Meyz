#!/usr/bin/env node
// protect-migrations: Claude Code PreToolUse hook.
//
// Blocks changes to SQL migrations that are already applied, i.e. present on
// `main` (local or `origin/main`). Rule from AGENTS.md: "Never edit a migration
// that has already been applied." New migrations (not on main yet) stay editable.
//
// Covers Edit/Write/MultiEdit tool calls and common mutating shell commands
// (rm, mv, cp, sed -i, perl -i, redirections, tee, truncate, git rm/mv/checkout/restore).
// Written in Node (no jq, no bash) so it also runs on Windows.

import { execFileSync } from "node:child_process";
import path from "node:path";

const MIGRATIONS_DIR = "src-tauri/migrations/";
const MAIN_REFS = ["origin/main", "main"];

const input = await readStdin();
let payload;
try {
  payload = JSON.parse(input);
} catch {
  process.exit(0); // Not our business: let Claude Code handle malformed input.
}

const projectDir = process.env.CLAUDE_PROJECT_DIR || payload.cwd || process.cwd();
const tool = payload.tool_name;
const toolInput = payload.tool_input ?? {};

let candidates = [];
if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
  const filePath = toolInput.file_path ?? toolInput.notebook_path;
  if (filePath) candidates.push(filePath);
} else if (tool === "Bash") {
  candidates = migrationPathsTouchedByShell(String(toolInput.command ?? ""));
}

const blocked = [...new Set(candidates.map(toRepoPath).filter(isAppliedMigration))];

if (blocked.length > 0) {
  const reason =
    `protect-migrations: ${blocked.join(", ")} ${blocked.length > 1 ? "are" : "is"} already on main ` +
    `(applied). Never edit an applied migration (AGENTS.md, Database rules). ` +
    `Create a new numbered migration in ${MIGRATIONS_DIR} instead.`;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
}
process.exit(0);

// --- helpers -----------------------------------------------------------------

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => resolve(data));
  });
}

/** Converts a path (absolute or relative to the project) into a repo-relative POSIX path. */
function toRepoPath(p) {
  const absolute = path.resolve(projectDir, p);
  return path.relative(projectDir, absolute).split(path.sep).join("/");
}

function isMigrationPath(repoPath) {
  // Case-insensitive: Windows file systems are (AGENTS.md, Portability rules).
  return repoPath.toLowerCase().startsWith(MIGRATIONS_DIR) && repoPath.toLowerCase().endsWith(".sql");
}

function isAppliedMigration(repoPath) {
  if (!isMigrationPath(repoPath)) return false;
  return MAIN_REFS.some((ref) => {
    try {
      execFileSync("git", ["cat-file", "-e", `${ref}:${repoPath}`], { cwd: projectDir, stdio: "ignore" });
      return true;
    } catch {
      return false; // Ref missing or file not on that ref.
    }
  });
}

/**
 * Returns migration file paths that a shell command would modify, delete or move.
 * Heuristic: only flags commands that both mention a migration file and contain
 * a mutating operation. Read-only commands (cat, grep, git diff) pass.
 */
function migrationPathsTouchedByShell(command) {
  const mentioned = command.match(/[^\s'"`;|&<>()]*src-tauri[\\/]+migrations[\\/]+[^\s'"`;|&<>()]+\.sql/gi) ?? [];
  if (mentioned.length === 0) return [];

  const mutating =
    /(^|[\s;|&(])(rm|mv|cp|truncate|tee|dd|install|unlink|shred)\s/i.test(command) ||
    /(^|[\s;|&(])(sed|perl|ruby)\s(?:[^;|&]*\s)?(-[a-z]*i|--in-place)/i.test(command) ||
    /(^|[^<>&0-9])>{1,2}(?!&)/.test(command) ||
    /\bgit\s+(rm|mv|checkout|restore|apply|am)\b/i.test(command) ||
    /\b(writeFile|appendFile|unlink|rename|rmSync|truncate)\w*\s*\(/.test(command) ||
    /\bopen\([^)]*,\s*['"][wa]/.test(command);

  return mutating ? mentioned : [];
}
