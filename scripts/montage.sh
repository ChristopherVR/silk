#!/bin/sh
# montage.sh out.png cols a.png b.png ... : tile screenshots into one picture for review.
out=$1; cols=$2; shift 2
n=$#; args=""; for f in "$@"; do args="$args -i $f"; done
ffmpeg -loglevel error -y $args -filter_complex "$(i=0; while [ $i -lt $n ]; do printf '[%d]scale=1000:-1,setsar=1[v%d];' $i $i; i=$((i+1)); done; i=0; while [ $i -lt $n ]; do printf '[v%d]' $i; i=$((i+1)); done; printf 'concat=n=%d:v=1,tile=%dx%d' $n $cols $(((n+cols-1)/cols)))" -frames:v 1 "$out"
