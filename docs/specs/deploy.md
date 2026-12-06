---
type: infrastructure
---
# Deploy — merges to main ship themselves

Shipping is a merge, not a ritual performed by someone who remembers the steps.

## Purpose

Check the application in CI, publish one versioned web image, and deploy that
image to an existing Azure VM after the matching main-branch CI run succeeds.

## Behavior

- `.github/workflows/ci.yml` installs dependencies, generates Prisma, checks
  types, runs tests, and builds the app on pull requests and pushes to main.
  It does not build Docker images, start Compose stacks, or run shell-script
  tests. Contributors do not need Docker for normal development.
- `.github/workflows/deploy.yml` builds the web app's production image and
  pushes to GHCR on pushes to main or manual dispatch. It runs independently
  of CI; publishing does not wait for CI or depend on its result. Pull requests
  only run CI and never publish images or run production migrations.
- The publishing workflow builds the triggering commit and publishes
  `ghcr.io/<lowercase-owner>/<lowercase-repo>/web:<commit-sha>` with
  `GITHUB_TOKEN`, using Buildx and GitHub Actions build caching.
- Publishing runs serially with `cancel-in-progress: false`.
- Image publishing itself needs no Azure credentials. A separate deployment
  job runs only on main, after publication and successful push CI for that
  exact commit. It skips rollout when main already points at a newer commit.
- Deployment authenticates with Azure OIDC and invokes VM Run Command. The
  GitHub identity trusts the repository's main-branch subject; the job does
  not select a GitHub environment that changes that subject. Its Azure role
  is scoped to the target VM. Personal SSH keys are not used by the workflow.
- Deployment uses `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, and
  `AZURE_SUBSCRIPTION_ID` secrets, plus `AZURE_RESOURCE_GROUP` and
  `AZURE_VM_NAME` variables. Optional `AZURE_DEPLOY_DIRECTORY` and
  `APP_ORIGIN` variables default to `/home/excsi/ingredia` and
  `https://ingredia.studio`.
- Optional `AZURE_BACKUP_KEEP` and `AZURE_MIN_FREE_GIB` variables default to
  five completed backups and a 2 GiB minimum free-space threshold. Each must
  be an integer from one through 9999; invalid values are rejected before
  modifying the stack.
- `.github/scripts/deploy-vm.sh` updates only the web and migration image
  declarations in the VM's existing Compose file. Runtime credentials,
  service configuration, the Compose project, and persistent volumes remain
  owned by the VM. Rollout does not copy the repository's local defaults over
  the server configuration or provision auth/storage resources.
- The deployment pulls the selected image before taking a verified private
  Postgres backup and applying pending migrations through Compose. Web and
  migrations use the same full commit tag. The backup is stored in the
  deployment directory's sibling `<directory-name>-backups` directory.
- Backup cleanup runs before image downloads and after a new backup is
  verified. It retains the newest configured number and always protects the
  current pre-migration backup, including after a failed rollout or clock
  correction. Cleanup recognizes only timestamped deployment `.dump` files
  in the private backup directory; unrelated files, directories, and symlinks
  are not deleted. An invalid or failed new backup does not replace a retained
  completed backup.
- Free space is checked before downloading and again before backing up. A
  low-space result stops the update before migrations; this threshold is a
  preflight check, not a quota on Docker image or database size. Deployment
  does not prune images, containers, or volumes. Transient backup files are
  removed if backup creation fails. Run Command receives the deployment
  script for execution; no helper script is installed in the app directory.
- Compose health, the running web image, and the public HTTPS health endpoint
  are verified. A failed update restores the previous Compose text and
  attempts to start the previous image. SQL migrations are never reversed.
  Recovery requires expand-only migrations and can itself fail.
- Deployments are serialized without cancellation of an active release. A
  host lock also prevents overlapping executions of the deployment script.
  The workflow requires an explicit success marker from Run Command, because
  Azure accepting a command is not proof that the application deployed.
- The web container starts the server without applying migrations.
- Secrets are supplied at runtime; `.env.example` documents every variable.
  Container health checks point at `/api/health`.
- `PG_POOL_MAX=1` against the shared class Postgres — connection etiquette.

## Image contract

- `apps/web/Dockerfile` uses the repository root as its build context and
  shares `node:24-bookworm-slim` plus OpenSSL between build and runtime stages.
- The build stage uses the pnpm version pinned by `package.json`, fetches
  dependencies from the lockfile before copying source, installs with
  `--frozen-lockfile --offline`, generates Prisma, and builds `apps/web`.
- The runtime copies the build workspace to the same `/app` path, including
  the generated Prisma client, migration runner, SQL migrations, and dependencies.
  It runs as `node`, serves on `0.0.0.0:3000`, disables Next telemetry, and
  starts Next directly from `/app/apps/web`.
- `.dockerignore` excludes local dependencies, build output, generated Prisma
  files, Git metadata, local database and storage state, and environment files.
- Compose build definitions reference this same Dockerfile with root context.

## Compose on one machine

- `compose.yaml` is the complete local stack: web, Postgres, Azurite, and a
  one-shot migration service. `docker compose up --build -d --wait` builds
  the web/migration image and starts it without Azure resources.
- `compose.prod.yaml` is a separate, complete VPS configuration with web,
  Postgres, and migrations. It pulls the required `APP_IMAGE` commit tag for
  both app processes and uses real Azure storage. Neither file uses profiles,
  includes, anchors, or an override file.
- Migrations wait for Postgres health; web waits for successful migration
  completion, and locally for Azurite health. A failed migration prevents a
  new web container from starting. Starting or restarting web alone does not
  apply migrations.
- Both files keep Postgres private to the Docker network and use a named
  database volume. Local Azurite also uses a named volume. `down` preserves
  these volumes; `down --volumes` removes their data.
- Local Postgres credentials and the public Azurite emulator key are local
  defaults only. Production requires the image, database password, auth
  credentials, HTTPS origin, and storage connection string. See
  [Environment](environment.md).
- Web binds to loopback port 3000 by default. A VPS reverse proxy supplies
  public HTTPS and forwards the original host/protocol. Proxy provisioning,
  automated server updates, worker/OCR services, and managed database setup
  are separate work. No worker is needed for the current capture API flow.
- Operations follow [run-compose](../runbooks/run-compose.md). VM updates can
  interrupt service. Compose does not provide a blue/green rollout; the
  deployment script provides best-effort image recovery on a failed update.

## Boundaries

The GitHub pipeline updates an already-provisioned VM through its existing
Compose stack. It does not create the VM, replace Caddy configuration, set up
Google OAuth, upload application credentials, or migrate storage providers.
The temporary VM preview can retain its explicitly selected local Compose
stack; this does not change the real-storage contract of `compose.prod.yaml`.
Traffic switching and Azure Container Apps deployment remain deferred. Google
sign-in and the storage and worker behavior keep their own contracts.

## Error states

| Failure | What happens |
|---|---|
| web cannot reach its database | health returns 503 and Compose reports it unhealthy |
| application checks fail | CI fails; the independent publishing workflow is unaffected |
| matching main push CI fails or does not finish within the gate timeout | deployment fails before contacting the VM |
| a newer commit reaches main before rollout | the older image can publish, but its rollout is skipped |
| image build or publish fails | publishing workflow fails; production database and web app are unchanged |
| pull or database backup fails | rollout stops before running migrations; the previous Compose configuration is restored |
| disk space is below the configured threshold | old excess backups are cleaned up; the update stops before migrations if space remains insufficient |
| Compose migration or health verification fails | the previous image configuration is restored and recovery is attempted; database changes are not automatically reverted |
| Azure returns no deployment success marker | the workflow fails even if the Run Command API request succeeded |
| production Compose variables are missing | configuration fails before starting services |

## Constraints & decisions

- GHCR, not ACR — free for public repos.
- Package visibility is configured separately in GitHub; publishing does not
  automatically make the image public or configure a deployment host.
- Migrations are append-only and expand-only during release: old code must
  continue working against the new schema if rollout fails or is deferred.
- The runtime retains the full build workspace to keep the web server and
  migration runner in one image; dependency pruning is outside this contract.
- The image uses pnpm without hardcoding the workspace package scope. No new
  application dependencies are required.
- CI and publishing are independent workflows; merge protection is configured
  separately in GitHub.
- The deferred Azure migration-job procedure is recorded in
  [provision-migration-job](../runbooks/provision-migration-job.md).
- Postgres uses a pinned major version; a major upgrade requires a separate
  data migration. Container restarts and named volumes do not replace backups.

## Verify

- `pnpm test`, `pnpm typecheck`, and `pnpm build` pass.
- Confirm CI has only the application checks job, with no Docker build,
  Compose startup, shell-script tests, or call to the publishing workflow.
- Confirm publishing has push-to-main and manual triggers, uses the root-context
  Dockerfile, and tags GHCR images with the triggering commit SHA. Publishing
  requires no Azure settings; only the main-branch deployment job uses them.
- Run `bash -n .github/scripts/deploy-vm.sh` to check Bash syntax. There is no
  separate deployment test script; deployment, failure recovery, and retention
  are verified through the operational drill.
- Confirm the deployment job waits for matching push CI, skips superseded
  commits, uses the published image output, and receives OIDC permission only
  in the deployment job.
- Drill a real image update and confirm migrations exit zero, the running web
  image matches the selected tag, the HTTPS health endpoint reports `db: "ok"`,
  and a private verified database backup exists before the update.
- Drill local or VPS container startup, migrations, storage, and persistence
  manually using [run-compose](../runbooks/run-compose.md).

## Key ADRs

- [ADR-0004](../adr/0004-prisma-orm.md) — Prisma and the database boundary.
