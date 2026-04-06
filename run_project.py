import subprocess
import os
import sys

def run():
    root = "/home/villen/Desktop/VillenShare"
    # We'll try to run npm run dev from root
    # Since we can't use a shell, we'll try to find the npm path
    npm_path = "/usr/bin/npm" # Common path
    if not os.path.exists(npm_path):
        npm_path = "npm" # Fallback to path search

    print(f"Starting npm run dev in {root}")
    try:
        # Use shell=False to avoid zsh hooks
        process = subprocess.Popen([npm_path, "run", "dev"], cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        # We'll just let it run in the background
        print(f"Process started with PID {process.pid}")
    except Exception as e:
        print(f"Error starting process: {e}")

if __name__ == "__main__":
    run()
