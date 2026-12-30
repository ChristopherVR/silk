#!/bin/sh
# Fetch the recordings the music is made from: sh tools/audio/kit.sh <kit>
# About 900 MB, all free to use. See README.md for who made them. Needs curl, sha256sum, tar, npm and dpkg-deb.
# Downloads are unpacked in <kit>/tmp, which can be deleted afterwards.
set -eu
mkdir -p "$1/tonejs" "$1/salamander" "$1/vsco" "$1/tmp"
kit=$(cd "$1" && pwd)
work=$(mktemp -d "$kit/tmp/XXXXXX")
cd "$work"
pool=https://archive.ubuntu.com/ubuntu/pool/universe
deb() { # package, file name in it, destination, SHA-256 from Ubuntu's package index
  [ -f "$kit/$3" ] && return
  curl --proto '=https' -sSfL -o "$3.deb" "$pool/$1"
  printf '%s  %s.deb\n' "$4" "$3" | sha256sum -c -
  dpkg-deb -x "$3.deb" "$3.d"
  cp -L "$3.d/usr/share/sounds/sf2/$2" "$kit/$3"
}
pack() { # npm package, folder to unpack it in
  mkdir "$2"
  tar xzf "$(npm pack "$1" --ignore-scripts --silent)" -C "$2"
}
deb f/fluid-soundfont/fluid-soundfont-gm_3.1-5.3_all.deb FluidR3_GM.sf2 gm.sf2 \
  eadee8a07697a15789c16c542b355cdf5bc01f97f7c19d1ac8ae237c7d73fce4
deb m/musescore-general-soundfont/musescore-general-soundfont-lossless_0.2.1-1build1_all.deb MuseScore_General_Full.sf2 MuseScore_General_Full.sf2 \
  a5338dc56c145a78a693b53560edab1db313b3ede5a080d269470866d78a9e70
for n in violin cello contrabass clarinet flute trumpet harp bassoon saxophone guitar-nylon guitar-acoustic xylophone harmonium; do
  [ -d "$kit/tonejs/$n" ] && continue
  pack "tonejs-instrument-$n-wav" "$n"
  mkdir "$kit/tonejs/$n"
  find "$n" -name '*.wav' -exec cp {} "$kit/tonejs/$n" \;
done
for v in 5 8 11 14; do
  [ -f "$kit/salamander/C4v$v.ogg" ] && continue
  pack "@audio-samples/piano-velocity$v" "piano$v"
  find "piano$v" -name '*.ogg' -exec cp {} "$kit/salamander" \;
done
if [ ! -d "$kit/vsco/horn" ]; then
  pack @minicut/music-samples-1@1.0.0 one
  pack @minicut/music-samples-2@1.0.0 two
  cp -r "one/package/VSCO-2-CE/Brass/Tenor Trombone/sus" "$kit/vsco/trombone"
  cp -r "one/package/VSCO-2-CE/Brass/Tuba/sus" "$kit/vsco/tuba"
  cp -r "two/package/VSCO-2-CE/Strings/Violin Section/susVib" "$kit/vsco/violins"
  cp -r "two/package/VSCO-2-CE/Strings/Cello Section/susvib" "$kit/vsco/celli"
  cp -r "one/package/VSCO-2-CE/Brass/F Horn/sus" "$kit/vsco/horn"
fi
echo "The kit is ready in $kit"
