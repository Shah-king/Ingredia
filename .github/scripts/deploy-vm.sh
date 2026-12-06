#!/usr/bin/env bash
# Update the VM's existing Compose stack, retaining credentials and data volumes.
# Usage: bash deploy-vm.sh IMAGE DIRECTORY [BACKUP_KEEP=5] [MIN_FREE_GIB=2]
set -Eeuo pipefail
umask 077

image=${1:?Pass a full GHCR commit tag}
deploy_dir=${2:?Pass the existing deployment directory}
backup_keep=${3:-5}
minimum_free_gib=${4:-2}

die() { printf '%s\n' "$*" >&2; exit 1; }

[[ $image =~ ^ghcr\.io/[a-z0-9._-]+/[a-z0-9._-]+/web:[0-9a-f]{40}$ ]] || die 'Expected a full GHCR web image commit tag.'
[[ $backup_keep =~ ^[1-9][0-9]{0,3}$ ]] || die 'BACKUP_KEEP must be a positive integer (at most 9999).'
[[ $minimum_free_gib =~ ^[1-9][0-9]{0,3}$ ]] || die 'MIN_FREE_GIB must be a positive integer (at most 9999).'
deploy_dir=$(realpath -e -- "$deploy_dir")
[[ $deploy_dir != / && -d $deploy_dir ]] || die 'Expected an existing application directory.'
compose_path="$deploy_dir/compose.yaml"
[[ -f $compose_path && ! -L $compose_path ]] || die 'Expected a regular compose.yaml file.'
backup_dir="${deploy_dir}-backups"
[[ ! -L $backup_dir ]] || die 'Refusing backup cleanup through a symlinked directory.'

cd -- "$deploy_dir"
compose=(docker compose)
if [[ -f runtime-secrets ]]; then
  compose+=(--env-file "$deploy_dir/runtime-secrets")
fi
compose+=(-f "$compose_path")

# Lock the existing Compose file without installing a lock file or helper.
exec 9< "$compose_path"
flock -n 9 || die 'Another deployment is already running.'
original=$(cat -- "$compose_path" && printf '.')
original=${original%.}
changed=false
starting=false
partial=''

finish() {
  result=$?
  trap - EXIT
  if (( result != 0 )); then
    if [[ $changed == true ]]; then
      printf '%s' "$original" > "$compose_path" || printf 'Could not restore Compose configuration.\n' >&2
    fi
    if [[ $starting == true ]]; then
      printf 'Update failed; attempting previous-image recovery. SQL migrations are not reversed.\n' >&2
      if ! "${compose[@]}" up --no-build --pull never -d --wait --wait-timeout 180; then
        printf 'Previous-image recovery failed; operator intervention is required.\n' >&2
      fi
    fi
  fi
  if [[ -n $partial && $partial == "$backup_dir/"* ]]; then
    rm -f -- "$partial"
  fi
  exit "$result"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

prune_backups() {
  local protected=${1:-} path name stamp fraction valid entry retained=0
  local -a entries=() ordered=()
  [[ -d $backup_dir ]] || return 0
  [[ ! -L $backup_dir ]] || die 'Refusing backup cleanup through a symlinked directory.'
  for path in "$backup_dir"/*.dump; do
    [[ -f $path && ! -L $path ]] || continue
    name=${path##*/}
    [[ $name =~ ^([0-9]{8}T[0-9]{6})([0-9]{6})?Z(-before-[0-9a-f]{7,40})?\.dump$ ]] || continue
    stamp=${BASH_REMATCH[1]}
    fraction=${BASH_REMATCH[2]:-000000}
    valid=$(date -u -d "${stamp:0:4}-${stamp:4:2}-${stamp:6:2} ${stamp:9:2}:${stamp:11:2}:${stamp:13:2}" +%Y%m%dT%H%M%S 2>/dev/null) || continue
    [[ $valid == "$stamp" ]] || continue
    entries+=("$stamp$fraction"$'\t'"$name")
  done
  (( ${#entries[@]} > 0 )) || return 0
  mapfile -t ordered < <(printf '%s\n' "${entries[@]}" | LC_ALL=C sort -r)
  # Preserve the current pre-migration backup even after a clock correction.
  [[ -z $protected ]] || retained=1
  for entry in "${ordered[@]}"; do
    path="$backup_dir/${entry#*$'\t'}"
    [[ $path != "$protected" ]] || continue
    if (( retained < backup_keep )); then
      retained=$((retained + 1))
    else
      [[ $(realpath -e -- "$path") == "$path" ]] || die 'Backup cleanup target escaped its directory.'
      rm -- "$path"
      printf 'Removed old database backup: %s\n' "${path##*/}"
    fi
  done
}

require_disk_space() {
  local available
  available=$(df -k --output=avail -- "$1" | tail -n 1)
  available=${available//[[:space:]]/}
  [[ $available =~ ^[0-9]+$ ]] || die 'Could not determine available disk space.'
  (( available >= minimum_free_gib * 1024 * 1024 )) || die "Insufficient disk space; at least $minimum_free_gib GiB free is required."
}

verify_running() {
  local service container actual state binding
  for service in web migrate; do
    container=$("${compose[@]}" ps --all --quiet "$service")
    [[ -n $container && $container != *$'\n'* ]] || die "Expected one $service container."
    actual=$(docker inspect --format '{{.Config.Image}}' "$container")
    [[ $actual == "$image" ]] || die "$service is not using the requested image."
    if [[ $service == migrate ]]; then
      state=$(docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' "$container")
      [[ $state == 'exited 0' ]] || die 'Migration did not exit successfully.'
    else
      binding=$(docker port "$container" 3000/tcp)
    fi
  done
  [[ $binding =~ ^127\.0\.0\.1:[0-9]+$ ]] || die 'Expected the web port to be published on loopback.'
  curl --fail --silent --show-error --max-time 20 "http://$binding/api/health" \
    | grep -Eq '"db"[[:space:]]*:[[:space:]]*"ok"' || die 'Application/database health check failed.'
}

"${compose[@]}" config --quiet
web_container=$("${compose[@]}" ps --all --quiet web)
migrate_container=$("${compose[@]}" ps --all --quiet migrate)
[[ -n $web_container && -n $migrate_container && $web_container != *$'\n'* && $migrate_container != *$'\n'* ]] || die 'Expected the existing web and migration containers.'
previous=$(docker inspect --format '{{.Config.Image}}' "$web_container")
previous_migrate=$(docker inspect --format '{{.Config.Image}}' "$migrate_container")
[[ $previous == "$previous_migrate" && ${previous%:*} == "${image%:*}" ]] || die 'Web and migrations must use the same GHCR repository/image.'
prune_backups

if [[ $previous == "$image" ]]; then
  verify_running
  printf 'Already running the requested image.\n'
else
  require_disk_space "$deploy_dir"
  replacement=$(printf '%s' "$original" | awk -v image="$image" '
    /^  [A-Za-z0-9_-]+:[[:space:]]*$/ { service=$1; sub(/:$/, "", service) }
    (service == "web" || service == "migrate") && /^    image:/ {
      count[service]++; $0="    image: " image
    }
    { print }
    END { if (count["web"] != 1 || count["migrate"] != 1) exit 1 }
  ')
  changed=true
  printf '%s\n' "$replacement" > "$compose_path"
  "${compose[@]}" config --quiet
  "${compose[@]}" pull web migrate

  mkdir -p -- "$backup_dir"
  chmod 700 -- "$backup_dir"
  require_disk_space "$backup_dir"
  # Run Command streams this script into Bash: children must not read its stdin.
  database_user=$("${compose[@]}" exec -T --interactive=false db sh -c 'printf %s "$POSTGRES_USER"' < /dev/null)
  database_name=$("${compose[@]}" exec -T --interactive=false db sh -c 'printf %s "$POSTGRES_DB"' < /dev/null)
  [[ -n $database_user && -n $database_name ]] || die 'Database user/name are missing.'
  partial=$(mktemp "$backup_dir/.backup-XXXXXXXX.partial")
  "${compose[@]}" exec -T --interactive=false db pg_dump -U "$database_user" -d "$database_name" -Fc < /dev/null > "$partial"
  [[ -s $partial ]] || die 'Database backup is empty.'
  "${compose[@]}" exec -T db pg_restore --list < "$partial" > /dev/null
  if (( EUID == 0 )); then
    chown --reference="$deploy_dir" -- "$partial"
  fi
  backup="$backup_dir/$(date -u +%Y%m%dT%H%M%S%6NZ).dump"
  [[ ! -e $backup ]] || die 'Backup filename already exists.'
  mv -- "$partial" "$backup"
  partial=''
  prune_backups "$backup"
  printf 'Verified database backup: %s\n' "$backup"

  starting=true
  "${compose[@]}" up --no-build --pull never -d --wait --wait-timeout 180
  verify_running
fi

printf 'INGREDIA_DEPLOY_SUCCESS %s\n' "$image"
