# Development with VS Code

Open the project folder in VS Code and run **Dev Containers: Reopen in Container**. The host needs Docker Compose, file-backed Codex authentication at `~/.codex/auth.json`, and the shared skills under `~/.codex/skills` and `~/.skills-manager/skills`.

The container uses a non-root user and opens the project at `/workspace`. Codex saves its local state in `.data/codex`. The host authentication file and skills are mounted read-only. VS Code forwards the host SSH agent when it is running. [VS Code SSH agent forwarding](https://code.visualstudio.com/remote/advancedcontainers/sharing-git-credentials#_using-ssh-keys)

Run `bun run dev` and open the forwarded localhost URL from VS Code. The development server listens on loopback and grants local dashboard access without a passkey. Save settings from the same forwarded address and port as the dashboard. Use a production build with an explicit `APP_ORIGIN` to test WebAuthn enrollment and sign-in.

Terminal Keeper prepares a manual `codex` command in the project directory.
