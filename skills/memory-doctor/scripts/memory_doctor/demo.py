"""Build a made-up Claude config folder, for trying the tool and for screenshots.

Everything in it is invented. It has the same problems real memory folders
collect: memories stranded in throwaway sessions, copies, stale notes, files
MEMORY.md forgot, and index lines that point nowhere.
"""
import os
import re
import shutil
import time
from pathlib import Path

DAY = 86400

# (project, file, type, age in days, in index?, description, body)
MEMORIES = [
    ("api", "feedback_run_tests_before_commit.md", "feedback", 3, True,
     "Run the full test suite before every commit, not only the tests for the changed file",
     "Run `make test` before every commit.\n\n**Why:** a change to the rate limiter passed its own tests and broke checkout (ACME-142).\n\n**How to apply:** if the suite takes over five minutes, say so and run it in the background. See [[ci-pipeline-layout]]."),
    ("api", "feedback_no_mocks_for_db.md", "feedback", 12, True,
     "Integration tests hit a real Postgres, never a mock",
     "Use the dockerised Postgres from `compose.test.yml`.\n\n**Why:** mocked queries hid a broken migration for two weeks.\n\n**How to apply:** new repository code gets a test against the real schema. Related: [[feedback-run-tests-before-commit]], [[postgres-migration-rules]]."),
    ("api", "project_rate_limiter_rewrite.md", "project", 6, True,
     "Rate limiter is moving from in-memory counters to Redis token buckets; ships in phases",
     "Phase 1 (done): shadow mode behind `RATE_LIMIT_V2`.\nPhase 2: enforce for free tier.\nPhase 3: enforce everywhere, delete v1.\n\nTracked in ACME-142 and ACME-158. Owner asked for no behaviour change for paid plans until phase 3.\n\nSee [[redis-cluster-notes]] and [[feedback-run-tests-before-commit]]."),
    ("api", "project_checkout_incident.md", "project", 40, True,
     "Checkout outage on a Friday deploy: root cause and what changed afterwards",
     "A config flag defaulted to on in production only. Fix: defaults live in one file, and deploys after 15:00 on Friday need a second approver.\n\nLinked: ACME-142, [[project-rate-limiter-rewrite]]."),
    ("api", "reference_ci_pipeline_layout.md", "reference", 20, True,
     "Where each CI stage lives and which ones can be re-run alone",
     "- `lint` and `unit` run on every push.\n- `integration` needs the `db` service; re-run it alone with `ci retry integration`.\n- `deploy-preview` only runs on labelled PRs.\n\nDashboard: https://ci.example.com/acme/api"),
    ("api", "reference_redis_cluster_notes.md", "reference", 64, True,
     "Redis cluster topology and the commands that are safe to run in production",
     "Three shards, one replica each. `SCAN` is fine, `KEYS` is not. Failover drill notes are in the runbook. Used by [[project-rate-limiter-rewrite]]."),
    ("api", "reference_postgres_migration_rules.md", "reference", 130, True,
     "Rules for writing migrations that are safe to run on a live table",
     "Add columns as nullable, backfill in batches, then add the constraint. Never rename a column in one step. See [[feedback-no-mocks-for-db]]."),
    ("api", "feedback_commit_message_style.md", "feedback", 150, True,
     "Commit subjects are imperative, under 60 characters, with the ticket id at the end",
     "Example: `Reject expired tokens at the gateway (ACME-158)`.\n\n**Why:** the release notes are generated from subjects.\n\n**How to apply:** no trailing period, no emoji."),
    ("api", "project_billing_export_v1.md", "project", 210, True,
     "Old plan for the nightly billing export; superseded by the events pipeline",
     "The export wrote CSV to a bucket every night. It was replaced in the spring. Kept for history. Follow-up was meant to go in [[billing-events-pipeline]]."),
    ("api", "feedback_prefer_small_prs.md", "feedback", 95, True,
     "Keep pull requests under roughly 400 changed lines and one concern each",
     "**Why:** large PRs sat unreviewed for days.\n\n**How to apply:** split refactors from behaviour changes, and stack them."),
    ("api", "project_gateway_auth_notes.md", "project", 2, False,
     "Working notes on moving token checks into the gateway",
     "Draft. The gateway verifies signatures; services still check scopes. Open question: where to cache the JWKS. Related to ACME-158 and [[project-rate-limiter-rewrite]]."),
    ("api", "reference_oncall_handbook.md", "reference", 30, True,
     "Who to page for what, and the first five things to check",
     "Paging policy: https://wiki.example.com/oncall\n\nFirst checks: error rate, queue depth, last deploy, feature flags, Redis memory. See [[reference-redis-cluster-notes]] and [[incident-template]]."),
    ("web", "feedback_run_tests_before_commit.md", "feedback", 70, True,
     "Run the full test suite before every commit, not only the tests for the changed file",
     "Run `make test` before every commit.\n\n**Why:** a change to the rate limiter passed its own tests and broke checkout (ACME-142).\n\n**How to apply:** if the suite takes over five minutes, say so and run it in the background."),
    ("web", "feedback_design_tokens_only.md", "feedback", 9, True,
     "Colours and spacing come from design tokens; no raw hex values in components",
     "**Why:** the dark theme broke in eleven places that used literals.\n\n**How to apply:** if a token is missing, add it to `tokens.css` first. See [[reference-component-library]]."),
    ("web", "reference_component_library.md", "reference", 45, True,
     "Where the shared components live and how to preview them",
     "Storybook: https://ui.example.com. Components are in `packages/ui`. Follow [[feedback-design-tokens-only]]."),
    ("web", "project_checkout_redesign.md", "project", 15, True,
     "Checkout redesign: one page instead of three steps, shipping behind a flag",
     "Goal: fewer drop-offs on mobile. Flag: `checkout_single_page`. Depends on the API work in ACME-158. Design review notes in [[checkout-research-findings]]."),
    ("web", "feedback_accessibility_checks.md", "feedback", 110, True,
     "Every new screen is checked with a keyboard and a screen reader before review",
     "**Why:** a modal trapped focus in production.\n\n**How to apply:** tab through it, then run the axe check."),
    ("web", "project_i18n_rollout.md", "project", 180, True,
     "Plan for adding German and Japanese; strings move to message files first",
     "Step one is extraction, step two is the translation vendor. Paused since the summer."),
    ("web", "feedback_no_default_exports.md", "feedback", 5, False,
     "Use named exports everywhere so renames are caught by the compiler",
     "**Why:** a default export was renamed in one place only.\n\n**How to apply:** the lint rule is on; don't disable it per file."),
    ("home", "user_role_and_stack.md", "user", 25, True,
     "Backend engineer at Acme; mostly Go and Postgres, some TypeScript",
     "Prefers short answers and seeing the diff before a long explanation. Works across [[project-rate-limiter-rewrite]] and the web checkout."),
    ("home", "feedback_ask_before_pushing.md", "feedback", 50, True,
     "Never push or open a PR without asking first",
     "**Why:** a draft branch was pushed to a shared remote by mistake.\n\n**How to apply:** show the diff and the command, then wait."),
    ("home", "feedback_reply_language.md", "feedback", 100, True,
     "Reply in the language of the question; keep code and commands in English",
     "**Why:** mixed-language answers were hard to paste into tickets.\n\n**How to apply:** applies to commit messages too: always English."),
    ("home", "reference_team_directory.md", "reference", 160, True,
     "Who owns which service",
     "API: platform team. Web: storefront team. Data: analytics team. See [[reference-oncall-handbook]]."),
    ("home", "project_laptop_setup.md", "project", 240, True,
     "Steps used to set up the new laptop",
     "Homebrew bundle, dotfiles repo, SSH keys from the password manager. Done; kept as a checklist."),
    ("dotfiles", "feedback_shell_is_zsh.md", "feedback", 8, True,
     "The shell is zsh: wrap loops and globs in bash -c",
     "**Why:** unquoted globs abort with \"no matches found\".\n\n**How to apply:** scripts start with `#!/usr/bin/env bash`."),
    ("dotfiles", "reference_brewfile_layout.md", "reference", 75, True,
     "How the Brewfile is split between work and personal machines",
     "`Brewfile.common`, then one file per machine. Run `brew bundle --file` with both."),
    ("scratch-a", "feedback_run_tests_before_commit.md", "feedback", 28, True,
     "Run the full test suite before every commit, not only the tests for the changed file",
     "Run `make test` before every commit.\n\n**Why:** a change to the rate limiter passed its own tests and broke checkout.\n\n**How to apply:** if the suite takes over five minutes, say so and run it in the background."),
    ("scratch-a", "feedback_explain_before_big_refactor.md", "feedback", 28, True,
     "Before a refactor that touches more than five files, explain the plan first",
     "**Why:** a surprise rename made a review impossible to follow.\n\n**How to apply:** list the files and the order, then wait for a yes."),
    ("scratch-a", "reference_staging_urls.md", "reference", 28, True,
     "Staging URLs for the API and the storefront",
     "API: https://api.staging.example.com\nWeb: https://staging.example.com\nBoth sit behind the VPN."),
    ("scratch-b", "project_pricing_page_copy.md", "project", 14, True,
     "Decisions from the pricing page copy review",
     "Three plans, annual toggle on by default, no asterisks. Final copy is in the doc linked from ACME-171."),
    ("scratch-b", "feedback_tables_over_prose.md", "feedback", 14, True,
     "Use a table when comparing more than two options",
     "**Why:** long comparisons in paragraphs were hard to scan.\n\n**How to apply:** one row per option, shortest useful cell text."),
    ("gone", "project_prototype_search.md", "project", 200, True,
     "Notes from the search prototype that was never shipped",
     "Tried trigram indexes first, then a small vector store. The repo was archived."),
    ("gone", "feedback_prototype_speed_over_tests.md", "feedback", 200, True,
     "In the prototype repo, skip tests and optimise for speed of iteration",
     "Only applied to the prototype. Conflicts with [[feedback-run-tests-before-commit]] everywhere else."),
]

PROJECT_DIRS = {
    "api": "code/acme/api",
    "web": "code/acme/web",
    "home": "",
    "dotfiles": "code/dotfiles",
}
SCRATCH_KEYS = {
    "scratch-a": "-Users-dev-Library-Application-Support-Claude-scratch-workspaces-1a22-a8e6-scratch-2026-01-12-349009",
    "scratch-b": "-Users-dev-Library-Application-Support-Claude-scratch-workspaces-1a22-a8e6-scratch-2026-01-26-6cd1ea",
    "gone": "-Users-dev-code-archive-search-prototype",
}

GLOBAL_CLAUDE_MD = """# How to work with me

- Reply in the language I write in. Code, paths and commands stay in English.
- Show the diff before you commit. Never push without asking.
- Prefer the smallest change that fixes the problem.

# Gotchas

- The API integration tests need Docker running.
- `make dev` starts both services; the web app proxies `/api` to port 8080.
"""


def key_for(path):
    return re.sub(r"[^A-Za-z0-9]", "-", str(path))


PROJECT_CLAUDE_MD = {
    "api": "# acme/api\n\nGo service behind the public gateway.\n\n## Commands\n\n- `make test` runs unit tests.\n- `make lint` must pass before a commit.\n- `make run` starts the service on port 8080.\n\n## Rules\n\n- Migrations are append-only. Never edit one that has shipped.\n- Every handler returns errors through `apierr`, not raw strings.\n",
    "web": "# acme/web\n\nNext.js storefront.\n\n## Commands\n\n- `pnpm dev` starts the app.\n- `pnpm test` runs Vitest.\n\n## Rules\n\n- Named exports only.\n- All user-facing text goes through `t()`.\n",
}


def build(dest, now=None):
    """Create the demo tree under dest and return (root, home)."""
    dest = Path(dest)
    now = now or time.time()
    if dest.exists():
        shutil.rmtree(dest)
    home = dest / "home"
    root = home / ".claude"
    (root / "projects").mkdir(parents=True)
    (root / "CLAUDE.md").write_text(GLOBAL_CLAUDE_MD)
    os.utime(root / "CLAUDE.md", (now - 20 * DAY, now - 20 * DAY))

    keys = dict(SCRATCH_KEYS)
    for name, rel in PROJECT_DIRS.items():
        real = home / rel if rel else home
        real.mkdir(parents=True, exist_ok=True)
        keys[name] = key_for(real.resolve())

    for name, text in PROJECT_CLAUDE_MD.items():
        fp = home / PROJECT_DIRS[name] / "CLAUDE.md"
        fp.write_text(text)
        os.utime(fp, (now - 12 * DAY, now - 12 * DAY))

    index = {}
    for project, fname, mtype, age, indexed, desc, body in MEMORIES:
        mdir = root / "projects" / keys[project] / "memory"
        mdir.mkdir(parents=True, exist_ok=True)
        slug = re.sub(r"^(feedback|project|reference|user)_", "", fname[:-3]).replace("_", "-")
        name = slug if mtype in ("reference",) else fname[:-3].replace("_", "-")
        text = "---\nname: %s\ndescription: %s\nmetadata:\n  type: %s\n---\n\n%s\n" % (name, desc, mtype, body)
        fp = mdir / fname
        fp.write_text(text)
        os.utime(fp, (now - age * DAY, now - age * DAY))
        if indexed:
            index.setdefault(project, []).append("- [%s](%s) — %s" % (name, fname, desc[:90]))

    # two index lines that point at files that are gone
    index["api"].append("- [billing-events-pipeline](project_billing_events_pipeline.md) — replaced the nightly export")
    index["web"].append("- [checkout-research-findings](reference_checkout_research.md) — notes from five user interviews")
    for project, lines in index.items():
        (root / "projects" / keys[project] / "memory" / "MEMORY.md").write_text("\n".join(lines) + "\n")
    return root, home
