#!/usr/bin/env bash
# Answers the macOS system audio prompt in advance: 2 allows, 0 refuses. Screen recording is always
# allowed. Edits the system's own permission database, which only works with System Integrity
# Protection off, as on a GitHub runner. Never run it on a Mac someone uses.
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'only for a GitHub runner'; exit 1; }

# macOS asks on behalf of the process that started everything, not Electron.
clients=(com.github.Electron:0 /bin/bash:1 /opt/hca/hosted-compute-agent:1 /usr/local/opt/runner/provisioner/provisioner:1)
for db in "/Library/Application Support/com.apple.TCC/TCC.db" "$HOME/Library/Application Support/com.apple.TCC/TCC.db"; do
  for client in "${clients[@]}"; do
    for grant in kTCCServiceScreenCapture:2 "kTCCServiceAudioCapture:$1"; do
      sudo sqlite3 "$db" "INSERT OR REPLACE INTO access
        (service, client, client_type, auth_value, auth_reason, auth_version, indirect_object_identifier, flags)
        VALUES ('${grant%:*}', '${client%:*}', ${client##*:}, ${grant##*:}, 3, 1, 'UNUSED', 0);"
    done
  done
done
sudo killall tccd || true
sleep 2
