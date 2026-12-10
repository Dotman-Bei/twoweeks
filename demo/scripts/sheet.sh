#!/bin/bash
# usage: sheet.sh clip.mp4 out.png  -> 6-frame contact sheet (3x2)
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
ffmpeg -y -loglevel error -i "$1" -vf "fps=6/$d,scale=640:-1,tile=3x2:padding=6:color=0x333333" -frames:v 1 "$2"
echo "$1 duration $d"
