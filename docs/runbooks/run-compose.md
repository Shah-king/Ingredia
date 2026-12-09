# The local or VPS Compose stack needs to start or update

**Use when:** starting the containerized app locally or deploying a tested image
on a single VPS.
**Last drilled:** local Docker and manual VM image updates with HTTPS health;
GitHub OIDC rollout and live Google OAuth are not drilled.

## Before you start

- Install Docker with Compose v2 or later.
- Obtain the three existing auth credentials from the maintainer. Supply them
  through the shell or an untracked `.env`; never put them in the image or Git.
- For a VPS, have a tested GHCR commit tag, an Azure Storage connection string,
  a public HTTPS origin, and a trusted reverse proxy forwarding to loopback
  port 3000. Register `<origin>/api/auth/callback/google` with Google.
- Blast radius: startup applies pending SQL migrations to the selected Docker
  database volume. Updating production can interrupt the running app.

## Steps

1. For local use, set `AUTH_SECRET`, `AUTH_GOOGLE_ID`, and `AUTH_GOOGLE_SECRET`,
   then run:
   ```bash
   docker compose up --build -d --wait
   ```
   Open `http://localhost:3000`. Set `WEB_PORT` if port 3000 is already in use;
   register the matching localhost Google redirect URI for sign-in.
2. For a VPS, copy `compose.prod.yaml` and set `APP_IMAGE`, `POSTGRES_PASSWORD`,
   `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`, and
   `AZURE_STORAGE_CONNECTION_STRING`. Use a strong random hex database password
   so it is safe in the internal connection URL. Run:
   ```bash
   docker compose -f compose.prod.yaml pull
   docker compose -f compose.prod.yaml up -d --wait
   ```
   If the package is private, authenticate Docker to GHCR with read access.
   No source checkout or image build is needed on the VPS.
3. Inspect startup and migration status:
   ```bash
   docker compose ps -a
   docker compose logs migrate web
   ```
   Add `-f compose.prod.yaml` after `docker compose` for production commands.
4. Before updating the VPS, back up Postgres and confirm the new migration is
   compatible with the running app. Change `APP_IMAGE` to the new tested commit
   tag, then repeat the production pull/up commands; web and migrate use that
   same version. A completed migration is not undone by reverting the image.
5. Stop locally with `docker compose down`, or on the VPS with
   `docker compose -f compose.prod.yaml down`. These commands preserve volumes.
   **Destructive:** adding `--volumes` deletes that stack's persisted database
   and, locally, uploaded files. Do not use it for a normal restart or update.

## Automatic rollout to the existing Azure VM

- GitHub's `Publish and deploy` workflow publishes the triggering commit, then
  waits for successful main push CI for that exact commit. A superseded commit
  can publish, but does not deploy. Pull requests do not deploy.
- Configure Azure OIDC trust for the repository's main-branch subject and
  grant the deployment identity Virtual Machine Contributor on the target VM.
  Repositories using immutable subjects include the owner and repository IDs
  in that subject. A GitHub environment changes the subject and requires a
  matching federated credential; this workflow uses the main-branch subject.
- Set Actions secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, and
  `AZURE_SUBSCRIPTION_ID`. Set variables `AZURE_RESOURCE_GROUP` and
  `AZURE_VM_NAME`. Optional `AZURE_DEPLOY_DIRECTORY` and `APP_ORIGIN` default
  to `/home/excsi/ingredia` and `https://ingredia.studio`.
- The VM must already have Docker Compose, Bash, curl, GNU coreutils, awk,
  grep, flock, and an existing `compose.yaml` with web, migrate, and db
  containers. Run Command executes the deployment script as root. Private
  GHCR packages also require Docker registry authentication on the VM.
- Application auth/storage credentials are configured on the VM. An existing
  private `runtime-secrets` file is passed with `--env-file`; the workflow
  does not create, print, or upload application credentials. The temporary
  preview's existing local Compose stack can remain in place.
- The workflow sends `.github/scripts/deploy-vm.sh` to Azure VM Run Command.
  It updates only web/migrate image tags, pulls the image, verifies a Postgres
  backup, and runs Compose. Caddy and persistent volumes are retained.
- Backups go into the deployment directory's sibling `<directory>-backups`
  folder. `AZURE_BACKUP_KEEP` defaults to five completed backups. Cleanup runs
  before image pulls and after a verified new backup, preserving the current
  pre-migration backup. It deletes only recognized timestamped deployment
  `.dump` files; unrelated files and symlinks are left alone.
- `AZURE_MIN_FREE_GIB` defaults to 2. Space is checked before pulling and
  before backing up. Both optional numeric settings accept integers from one
  through 9999. The free-space threshold is a preflight guard, not a quota:
  large images/databases and retained Docker images still need disk monitoring.
- On update failure, the script restores the previous Compose configuration
  and attempts to start the previous image. Migrations are not reversed.
  Inspect the database before manual recovery if a migration failed.

## Verify it worked

1. Check `http://localhost:3000/api/health` locally or `<AUTH_URL>/api/health`
   on the VPS. Expect HTTP 200 and `db: "ok"`.
2. Confirm `migrate` exited with code 0 and web/db are healthy. Local Azurite
   must also be healthy.
3. Sign in with Google, upload an image, recreate the containers with down/up,
   and confirm the capture and uploaded file remain. Do not remove volumes.
4. For automatic rollout, confirm the GitHub deployment job reports its exact
   image success marker, the running web/migrate images match that tag,
   migrate exited zero, and public HTTPS health returns `db: "ok"`.
5. For the retention drill, inspect the private backup directory before and
   after enough real image updates to exceed the configured count. Confirm
   only the newest configured number of deployment backups remain and the
   pre-migration backup from the latest attempt is retained. Keep any test
   data disposable; do not manufacture backup files on a production VM.

## If this didn't work

1. Inspect `docker compose logs db migrate web` (and `azurite` locally). Fix a
   failed migration before trying to start web; do not edit applied SQL files.
2. For local uploads, verify Azurite is healthy. The connection uses Docker
   service names, not host loopback addresses.
3. For VPS uploads, check the Azure storage connection and network access.
   For sign-in, check the public HTTPS origin, proxy headers, and Google callback.
4. If an existing database rejects a new password, restore the configured
   password or rotate it in Postgres. Changing `.env` alone does not rotate it.
5. For automatic rollout, inspect the GitHub job output for CI-gate, OIDC,
   Run Command, backup, migration, and health failures. A timed-out GitHub
   job does not necessarily cancel its Azure command; inspect the VM before
   retrying. Missing success markers are deployment failures, even if Azure
   accepted the command.
6. For low disk space, inspect `df -h`, the retained backup sizes, and
   `docker system df`. Automatic cleanup covers deployment backups only;
   do not remove database/upload volumes to free space.

## Related

- [Deploy contract](../specs/deploy.md)
- [Environment variables](../specs/environment.md)
