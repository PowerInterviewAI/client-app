#!/usr/bin/env bash
# Answers the macOS system audio prompt in advance: 2 allows, 0 refuses. Screen recording and pressing
# keys are always allowed. Edits the system's own permission database, which only works with System
# Integrity Protection off, as on a GitHub runner. Never run it on a Mac someone uses.
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'only for a GitHub runner'; exit 1; }

# macOS asks on behalf of the process that started everything, not Electron.
clients=(com.github.Electron:0 /bin/bash:1 /opt/hca/hosted-compute-agent:1 /usr/local/opt/runner/provisioner/provisioner:1)
grants=(kTCCServiceScreenCapture:2 kTCCServicePostEvent:2 kTCCServiceAccessibility:2 "kTCCServiceAudioCapture:$1")
system="/Library/Application Support/com.apple.TCC/TCC.db"
user="$HOME/Library/Application Support/com.apple.TCC/TCC.db"

# Now and then the permission service goes on with the old answers, so one of them is tried: a press
# of the Fn key, which does nothing.
for attempt in 1 2 3 4 5; do
  for db in "$system" "$user"; do
    for client in "${clients[@]}"; do
      for grant in "${grants[@]}"; do
        sudo sqlite3 -cmd '.timeout 5000' "$db" "INSERT OR REPLACE INTO access
          (service, client, client_type, auth_value, auth_reason, auth_version, indirect_object_identifier, flags)
          VALUES ('${grant%:*}', '${client%:*}', ${client##*:}, ${grant##*:}, 3, 1, 'UNUSED', 0);"
      done
    done
  done
  sudo killall tccd || true
  sleep 2
  if osascript -e 'tell application "System Events" to key code 63'; then
    echo "The permissions are in place (attempt $attempt)."
    exit
  fi
done
echo '::error::This Mac does not take the permissions the tests need. Nothing was tested; run the job again.'
exit 1
