Independent Firefox Browser — Project Rules

Project objective

Build an independent, privacy-focused desktop browser using Mozilla Firefox and Gecko as its foundation.

 First-release requirements

1. Built-in tracker and advertisement blocking enabled by default.
2. Zero telemetry and no automatic transmission of browsing information.
3. Independent browser branding and identity.
4. Single Persistent Tab Containers:
   - One visible browser tab represents a container.
   - Users can navigate between saved pages inside the container without opening ordinary browser tabs.
   - Containers persist across browser restarts.
   - Password-protected containers must use authenticated encryption.
   - Restore URLs and supported browsing-session information.
   - Do not claim arbitrary JavaScript memory can be restored.
5. Low memory consumption without compromising reliability, security or website compatibility.
6. Calm, minimal and consistent user interface.

 Security boundaries

- No agentic or autonomous browsing.
- No AI-controlled clicking, typing, navigation or form submission.
- AI must not access saved passwords, authentication secrets or password-manager data.
- Do not weaken Firefox process isolation or browser security.
- Treat webpage content as untrusted input.
- No telemetry by default, including third-party analytics SDKs.
- Crash-report uploads require explicit user consent.

 Engineering rules

- Preserve upstream Firefox functionality wherever possible.
- Prefer extending existing Mozilla components over duplicating them.
- Avoid unnecessary modifications to Gecko internals.
- Follow repository AGENTS.md and CLAUDE.md instructions.
- Use existing Mozilla development tools and skills.
- Provide source-file references for architectural findings.
- Verify changes with appropriate tests.
- Never make unrelated modifications.
- Never commit, push or submit patches without explicit approval.

 Agent collaboration

- One designated agent owns implementation at a time.
- Other agents initially operate in read-only research and review mode.
- All agents must follow this file.
- PROJECT_RULES.md does not override Mozilla repository instructions.
- Report assumptions separately from verified implementation facts.
