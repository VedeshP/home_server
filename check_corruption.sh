#!/usr/bin/env bash
# check_corruption.sh - Fully decode video files to detect internal corruption
# Usage: ./check_corruption.sh /path/to/file.mkv OR ./check_corruption.sh /path/to/folder

if [[ -z "$1" ]]; then
  echo "Usage: $0 <file-or-directory>"
  exit 1
fi

TARGET="$1"

if [[ ! -e "$TARGET" ]]; then
  echo "Error: Target not found: $TARGET"
  exit 1
fi

check_file() {
  local file="$1"
  echo "========================================="
  echo "Checking: $file"
  echo "This will fully decode the file and may take a few minutes..."
  
  # Run ffmpeg to decode stream to null. Capture warnings and errors.
  output=$(ffmpeg -v warning -i "$file" -f null - 2>&1)
  
  if [[ $? -ne 0 ]] || echo "$output" | grep -qiE "error|corrupt|invalid"; then
    echo "[!] CORRUPTION DETECTED in $file"
    echo "Summary of errors:"
    echo "$output" | grep -iE "error|corrupt|invalid" | head -n 10
    echo "..."
  else
    echo "[✓] File looks good! No corruption detected."
  fi
}

if [[ -d "$TARGET" ]]; then
  echo "Scanning directory: $TARGET"
  find "$TARGET" -type f \( -iname "*.mkv" -o -iname "*.mp4" \) | while read -r f; do
    check_file "$f"
  done
else
  check_file "$TARGET"
fi
