FROM node:24.23.0-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates curl git jq openssh-client procps python3 python3-pip ripgrep sudo \
    && rm -rf /var/lib/apt/lists/* \
    && printf '%s\n' 'node ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/node \
    && chmod 0440 /etc/sudoers.d/node \
    && install -d -o node -g node /home/node/.agents /home/node/.codex

RUN npm install --global --no-audit --no-fund bun@1.4.5 @openai/codex@latest \
    && bun --version \
    && codex --version

USER node
WORKDIR /workspace
