# Download checks and notifications

## Dashboard

Each project has a name, an enabled state, one download URL, a check interval in whole minutes, an expected byte count, and an expected SHA-256. The administrator selects probe locations and Telegram recipients for the project from shared lists. The dashboard manages the shared Geonode and Telegram settings and shows each project's latest check and history by location.

## Target file

Each project checks one public HTTP or HTTPS download URL with a domain name or IP address. A successful probe receives an HTTP 200 response, the complete expected byte count, and a file matching the expected SHA-256. The result records the number of bytes received, including on an interrupted download.

The file-serving container has two HTTP endpoints.

- `GET /reach-check/file.bin` returns the bundled [50,000-byte fixture](../file-server/file.bin).
- `GET /reach-check/metadata.json` returns JSON with `sha256` and `sizeBytes` for the file served by that container.

Operators can publish the HTTP port directly or use a reverse proxy of their choice. A separate Docker Compose example shows how Traefik routes `/reach-check/` on an existing hostname to the container's internal port. Geonode-backed checks use public ports 80 or 443. [Geonode policy](https://geonode.com/acceptable-use-policy) · [Traefik routes](https://doc.traefik.io/traefik/reference/routing-configuration/http/routing/rules-and-priority/)

## Expected SHA-256

The administrator can enter a SHA-256 digest in the project form. The **Get SHA-256** button requests `metadata.json` alongside the file URL currently entered in the form and fills the expected digest and byte count. The project keeps the new values once the administrator saves the form.

## Telegram

After all selected proxies have finished a project's check run, any failed request triggers one message for each of the project's Telegram recipients. The first line shows the target's hostname or IP address and its port. The second line lists every failed location. The counts show successful requests out of the selected locations in each group.

```text
203.0.113.10:80 недоступен
МТС, Билайн, Интерсвязь
Доступность ру 4/7, другие: 3/3
```

## History retention

Completed check runs and their probe results expire after 30 days.
