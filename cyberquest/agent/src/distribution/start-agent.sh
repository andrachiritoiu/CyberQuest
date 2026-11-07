#!/bin/sh
exec java -jar "$(dirname "$0")/cyberquest-agent.jar" "$@"
