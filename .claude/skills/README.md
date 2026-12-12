# Vendored skills: UI/UX Pro Max

These skills come from the `ui-ux-pro-max` plugin in
https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT license),
version 2.15.0, commit `d638695a5f42a9ccf347025b6703872183d86f1d`.

They are copied here because `/plugin marketplace add` is not available in
Claude Code cloud sessions. Claude Code loads skills in `.claude/skills/`
automatically for this repository.

Skills: ui-ux-pro-max, design, design-system, ui-styling, brand, banner-design, slides.

To update, re-copy `.claude/skills/` from a newer checkout of that repository.
On a local machine you can instead run:

    /plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
    /plugin install ui-ux-pro-max@ui-ux-pro-max-skill

# Vendored skill: Impeccable

`impeccable/` and the five `impeccable-*` subagents in `../agents/` come from
the `impeccable` plugin in https://github.com/pbakaus/impeccable
(Apache 2.0, see `LICENSE-impeccable` and `NOTICE-impeccable.md`),
version 4.13.8, commit `d5d8b7526ed8818e8715ae446ed60dc3d949c900`.

Not included: the plugin's hooks (SessionStart, PostToolUse on Edit/Write, Stop),
which run the Impeccable engine automatically. To turn them on, run
`.claude/skills/impeccable/scripts/impeccable hooks on`.

The skill's `scripts/impeccable` launcher downloads a prebuilt engine binary from
this repository's GitHub releases on first use (checked against
`scripts/engine-checksums.txt`) and caches it in `~/.impeccable`. The engine
sends usage data to impeccable.style unless turned off with
`.claude/skills/impeccable/scripts/impeccable telemetry off`.

On a local machine you can instead run:

    /plugin marketplace add pbakaus/impeccable
    /plugin install impeccable@impeccable
