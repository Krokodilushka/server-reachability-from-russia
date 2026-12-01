# Server Reachability from Russia

A self-hosted dashboard that checks complete file downloads through Geonode locations in Russia and abroad. It records received bytes even when a transfer ends early and sends Telegram alerts for failed checks.

## Run the monitor

Copy [examples/monitor](examples/monitor) to the monitoring server. Copy `.env.example` to `.env` and set `APP_ORIGIN` to the dashboard's fixed HTTPS origin. Forward that hostname to the configured monitor port with your reverse proxy.

```sh
install -d -m 0700 .data/app
docker compose up -d
```

The monitor runs as UID 1000. Give that user write access to `.data/app` if you provision the directory as another account. The first visitor to complete WebAuthn enrollment owns the dashboard. Open the dashboard and register your passkey before sharing its address.

In the dashboard, save the Geonode API credentials, add probe locations and Telegram recipients, and create a project with a download URL and interval. The **Get SHA-256** button reads the file server metadata. The 30-day check history, passkeys, and settings are stored in the mounted directory. Keep `credentials.key` with that directory when backing it up.

To recover from losing all passkeys, use the Docker host's console.

```sh
docker compose exec monitor node scripts/reset-passkeys.mjs
```

The command invalidates current sessions and opens initial enrollment again.

## Run a file server

Copy [examples/file](examples/file) to a monitored server. Copy `.env.example` to `.env` and use port 80 for direct HTTP checks through Geonode.

```sh
docker compose up -d
```

Use `http://PUBLIC_IP/reach-check/file.bin` as the project's URL. The companion API lives at `/reach-check/metadata.json`.

For Traefik, set the hostname, network, and HTTPS entrypoint in `.env`, then use the optional override.

```sh
docker compose -f compose.yaml -f compose.traefik.yaml up -d
```

Use the site's HTTPS hostname for that project's URL. The file server can also run behind another reverse proxy that routes both paths to it.

## Development

Open the [Dev Container](docs/development.md), install dependencies with `bun install --frozen-lockfile`, and start the dashboard with `bun run dev`. Open `http://localhost:3000` for local access without a passkey. Run `bun run check:ci` before publishing. See [the monitoring specification](docs/monitoring.md) for scheduling and alert details.
