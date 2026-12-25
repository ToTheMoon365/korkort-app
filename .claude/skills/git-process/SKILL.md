---
name: git-process
description: Use for every git operation in the Teoriproffs repo, including creating branches, committing, opening or updating pull requests, cutting release branches (release/RBnnn), tagging, merging, and explaining how to check out and demo a release. Enforces branch naming, Conventional Commits with requirement references, protected main and the release-branch rules in docs/01-process/process-handbook.md.
---

# Git process

The rules live in `docs/01-process/process-handbook.md`, section 8. `pnpm install` activates the `commit-msg` hook in every clone.

## Never

- Commit or push directly to `main`, or force-push `main` or `release/*`.
- Merge a pull request without the PO's approval.
- Commit secrets, `.env` files, personal data or anything from `.research/`.
- Rewrite history that has been pushed.

## Branches

Name work branches `<type>/<ref>-<slug>`, for example `feat/WP-012-exam-timer` or `req/SYS-exam-simulation`. Check a name with `node tools/git/check-branch.mjs <name>`. Branch from an up-to-date `main` and merge within a few days.

## Commits

```text
feat(app): add countdown to the exam simulation

Shows the remaining time and submits the exam when it reaches zero.

Refs: SWR-APP-010, WP-012
```

- The header has at most 72 characters, uses the imperative and has no trailing period.
- `feat`, `fix`, `req`, `perf`, `refactor` and `test` need a `Refs` trailer with at least one ID.
- The hook rejects bad messages. Check a message manually with `node tools/git/commitlint.mjs --file <path>`.

## Pull requests

1. Push the branch after every commit that builds, so that any computer can resume the work (D-106).
2. After the first commit, open the pull request as a draft with the template. Its description names the issue with `Closes #n`, or `Part of #n` when more pull requests follow; CI fails a pull request without it. Work without an issue gets one first, added to the board. Add the pull request to the board too, with `gh project item-add 1 --owner ToTheMoon365 --url <url>` and the status In progress (D-150). The title follows the commit format. Start the description with a section "Progress" that lists what is done, the next step and the open questions, and update it at every push.
3. When the work is done, update the branch with `main` and run `pnpm trace` and `pnpm check`.
4. List requirement IDs, test cases and demo steps in the description, remove the Progress section, mark the pull request ready and move it to Review on the board.
5. Wait for green CI and the PO's approval. The PO squash-merges, and the branch is deleted.

## Release branches

1. Find the next number: `git branch -a --list "*release/RB*"`.
2. Create the branch from `main`: `git switch -c release/RB001 main`.
3. Set the version in `package.json` and in `apps/learner/app.json`, and write `RELEASE.md` with the version, the included work packages, the requirement IDs and the demo steps.
4. Push and confirm that CI builds the branch.
5. Fix bugs on `main` first and cherry-pick with `git cherry-pick -x`.
6. When the PO accepts the delivery, tag it: `git tag -a v0.1.0 -m "RB001"` and push the tag.

## Demo a release

Give the PO these steps:

```text
git fetch
git switch release/RB001
pnpm install --frozen-lockfile
pnpm demo
```

## Report

After any git task, state the branch, the commits created, the checks you ran and their results, and anything waiting for the PO.
