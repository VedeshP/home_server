#!/usr/bin/env bash
# cleanup_episodes.sh - Reset episode HLS status and purge transcoded files

DB_PATH="server_data/data/data.db"
HLS_DIR="server_data/transcoded_hls/episodes"

echo "========================================="
echo "Starting Episode Cleanup"
echo "========================================="

# 1. Update Database
if [[ -f "$DB_PATH" ]]; then
  echo "Resetting hls_ready=0 for all episodes in the database..."
  sqlite3 "$DB_PATH" "UPDATE episodes SET hls_ready = 0;"
  if [[ $? -eq 0 ]]; then
    echo "[✓] Database updated successfully."
  else
    echo "[!] Failed to update database."
  fi
else
  echo "[!] Database not found at $DB_PATH"
fi

# 2. Purge Transcoded Files
if [[ -d "$HLS_DIR" ]]; then
  echo "Deleting transcoded files in $HLS_DIR..."
  rm -rf "$HLS_DIR"/*
  if [[ $? -eq 0 ]]; then
    echo "[✓] Transcoded files deleted successfully."
  else
    echo "[!] Failed to delete transcoded files."
  fi
else
  echo "[i] Directory $HLS_DIR does not exist. Nothing to delete."
fi

echo "========================================="
echo "Cleanup Complete!"
