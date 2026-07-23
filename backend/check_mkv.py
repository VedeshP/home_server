# Usage via Docker Compose:
# docker compose exec api python check_mkv.py "/app/media/raw_movies/filename.mkv"
#
# Alternatively, you can use the check_mkv.bat wrapper!

import sys
import subprocess
import json

def check_mkv(file_path):
    print(f"Analyzing {file_path} (This might take a minute...)")
    try:
        # Get total duration from the file format (more reliable for MKVs than stream)
        cmd_info = [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "json", file_path
        ]
        info_output = subprocess.check_output(cmd_info).decode('utf-8')
        info_data = json.loads(info_output)
        duration = float(info_data['format']['duration'])

        # Get keyframe counts by scanning packets (Much faster and more reliable than decoding frames!)
        cmd_keys = [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_packets", "-show_entries", "packet=flags",
            "-of", "csv=p=0", file_path
        ]
        keys_output = subprocess.check_output(cmd_keys).decode('utf-8')
        
        # In the output, keyframes have a 'K' flag (e.g., 'K__' or 'K_')
        keyframes = [line for line in keys_output.strip().split('\n') if 'K' in line]
        keyframe_count = len(keyframes)

        if keyframe_count == 0:
            print("No keyframes detected. File may not be suitable for direct seeking.")
            return

        interval = duration / keyframe_count

        print("-" * 40)
        print(f"File: {file_path}")
        print(f"Duration: {duration:.2f} seconds")
        print(f"Keyframe count: {keyframe_count}")
        print(f"Average keyframe interval: {interval:.2f}s")
        print("-" * 40)

        if interval > 5:
            print("⚠️ WARNING: Average keyframe interval > 5 seconds.")
            print("Consider re-encoding with more frequent keyframes for smoother seeking.")
        else:
            print("✅ Keyframe interval is within acceptable range for direct playback.")

    except Exception as e:
        print(f"Error analyzing file: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python check_mkv.py /path/to/file.mkv")
        sys.exit(1)
    
    check_mkv(sys.argv[1])
