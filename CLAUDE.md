# SkillSpan frontend: Claude Code

Project rules are shared with Cursor and kept in one file. Edit that file, not this one:

@.cursor/rules/project-architecture.mdc

## Notes for Claude only

- Reply to the user in Arabic. Keep code, identifiers, code comments, and docs in English unless the user asks otherwise.
- Environment: Windows 10. PowerShell is the main shell; Git Bash is also available. Quote paths.
- Check work with `npm test` and `npm run lint`. Run `npm run build` too when a change touches routes, env, or imports.
- API contract: if `docs/docs.json` exists locally, it is the OpenAPI export of the backend docs. Look up paths, fields, and responses there instead of guessing. The file is gitignored and can fall behind the live docs, so ask the user to re-export it when it looks outdated. When it disagrees with a live payload, follow the live payload.
- Story status: section 7 of the rule above can fall behind. When it disagrees with the active story plan in `docs/` (for example `docs/plan-US-COMP-07.md`), the plan wins.
