#!/usr/bin/env bash
# Downloads the soundtrack (Mixkit track 839, free Mixkit licence) into public/music.mp3.
# It is not kept in git: the licence allows using it in the video, not redistributing the file.
set -euo pipefail
cd "$(dirname "$0")"
curl -fsSL -o public/music.mp3 https://assets.mixkit.co/music/839/839.mp3
echo "public/music.mp3 ready"
