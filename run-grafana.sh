#!/bin/bash
# Runs Grafana without Docker. Expects an unpacked Grafana in .grafana/ (see README.md).
set -e
cd "$(dirname "$0")"
ROOT="$PWD"
HOME_PATH="$(ls -d "$ROOT"/.grafana/grafana-* 2>/dev/null | head -1)"
if [ -z "$HOME_PATH" ]; then
  echo "Grafana was not found in .grafana/, see README.md"
  exit 1
fi

# Grafana looks for plugins in one folder, so link both builds there.
mkdir -p .grafana/plugins
for plugin in nurullahhpr-blindspot-panel nurullahhpr-campusweather-datasource; do
  ln -sfn "$ROOT/$plugin/dist" ".grafana/plugins/$plugin"
done

export DASHBOARDS_PATH="$ROOT/provisioning/dashboards"
export GF_PATHS_DATA="$ROOT/.grafana/data"
export GF_PATHS_PLUGINS="$ROOT/.grafana/plugins"
export GF_PATHS_PROVISIONING="$ROOT/provisioning"
export GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS=nurullahhpr-blindspot-panel,nurullahhpr-campusweather-datasource
# Local use only: no login, and not reachable from other computers.
export GF_SERVER_HTTP_ADDR=127.0.0.1
export GF_AUTH_ANONYMOUS_ENABLED=true
export GF_AUTH_ANONYMOUS_ORG_ROLE=Admin
export GF_ANALYTICS_REPORTING_ENABLED=false

exec "$HOME_PATH/bin/grafana" server --homepath "$HOME_PATH"
