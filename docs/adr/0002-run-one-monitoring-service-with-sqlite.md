# Run one monitoring service with SQLite

One container runs the Nuxt 4 dashboard, server API, and scheduled checks, with Vue 3 and Tailwind CSS 4 for the interface. SQLite keeps configuration, administrator credentials, and check history together for this single-instance deployment. The container stores the database in a directory bind-mounted from the host so the data survives container replacement.

GitHub Actions publishes two public, versioned images to GitHub Container Registry. One image runs the monitor and the other serves the test file and its metadata. Each release provides Docker Compose examples that pull the published images, so operators can run the appropriate service on each server with `docker compose up -d`.
