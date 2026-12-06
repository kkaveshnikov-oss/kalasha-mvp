---
name: kalasha-git-sync
description: Keep the Kalasha project source changes committed and synchronized with its GitHub repository after code edits.
---

# Kalasha Git synchronization

Use this skill for code changes in `/Users/kkaveshnikov/Documents/ChatGPT/Кальяша`.

After editing source code:

1. Run relevant checks, including `node --check` for changed JavaScript files.
2. Inspect `git status --short`. Never stage `.env`, `data.json`, `node_modules`, `.artifact_runtime`, or generated secrets.
3. Stage only intended source and configuration changes.
4. Create a focused commit with a concise message.
5. Push the current branch to `origin` and verify `git status --short --branch`.

The repository remote is `https://github.com/kkaveshnikov-oss/kalasha-mvp.git`. Do not rewrite history or force-push. If checks fail, credentials are unavailable, or unrelated changes are present, stop before pushing and report the exact blocker.

The repository has a `post-commit` hook that pushes ordinary commits automatically. Verify the hook output and remote status after every commit. Use an explicit push when the hook is unavailable or fails.
