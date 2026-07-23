#!/usr/bin/env bash
# check_mkv.sh - Verify MKV file keyframe density for direct playback
# Usage: ./check_mkv.sh /path/to/file.mkv
# The script uses ffprobe to extract keyframe interval information.

if [[ -z "$1" ]]; then
  echo "Usage: $0 /path/to/file.mkv"
  exit 1
fi

FILE="$1"

if [[ ! -f "$FILE" ]]; then
  echo "Error: File not found: $FILE"
  exit 1
fi

# Get total frames and duration
read -r total_frames duration <<< $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames,duration -of default=noprint_wrappers=1:nokey=1 "$FILE")

# Get keyframe timestamps (I-frames)
keyframe_times=$(ffprobe -v error -select_streams v:0 -skip_frame nokey -show_entries frame=pkt_pts_time -of csv=p=0 "$FILE")

# Count keyframes
keyframe_count=$(echo "$keyframe_times" | wc -l)

if [[ $keyframe_count -eq 0 ]]; then
  echo "No keyframes detected. File may not be suitable for direct seeking."
  exit 1
fi

# Compute average keyframe interval (seconds)
interval=$(echo "scale=2; $duration / $keyframe_count" | bc)

echo "File: $FILE"
echo "Duration: $duration seconds"
echo "Total frames: $total_frames"
echo "Keyframe count: $keyframe_count"
echo "Average keyframe interval: ${interval}s"

if (( $(echo "$interval > 5" | bc -l) )); then
  echo "Warning: Average keyframe interval > 5 seconds. Consider re-encoding with more frequent keyframes for smoother seeking."
else
  echo "Keyframe interval is within acceptable range for direct playback."
fi
