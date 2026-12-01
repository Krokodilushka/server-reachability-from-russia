# Development with VS Code

Open the project folder in VS Code and run **Dev Containers: Reopen in Container**. The host needs Docker Compose, file-backed Codex authentication at `~/.codex/auth.json`, and the shared skills under `~/.codex/skills` and `~/.skills-manager/skills`.

The container uses a non-root user and opens the project at `/workspace`. Codex saves its local state in `.data/codex`. The host authentication file and skills are mounted read-only. VS Code forwards the host SSH agent when it is running. [VS Code SSH agent forwarding](https://code.visualstudio.com/remote/advancedcontainers/sharing-git-credentials#_using-ssh-keys)

Port `3000` is available for the dashboard when it is started manually. Terminal Keeper prepares a manual `codex` command in the project directory.
