import subprocess
import os
import sys

def run_ssh_command(command):
    key_path = os.environ.get("SSH_KEY_PATH")
    user_host = os.environ.get("EC2_HOST")

    if not key_path or not user_host:
        print("Error: Set SSH_KEY_PATH and EC2_HOST environment variables.")
        return

    # Check if key exists
    if not os.path.exists(key_path):
        print(f"Error: Key file not found at {key_path}")
        return

    # Set correct permissions for the key file (read-only for user)
    # SSH requires 400 or 600
    try:
        os.chmod(key_path, 0o400)
    except Exception as e:
        print(f"Warning: Could not set permissions on key file: {e}")

    ssh_cmd = [
        "ssh",
        "-i", key_path,
        "-o", "StrictHostKeyChecking=accept-new",
        user_host,
        command
    ]
    
    print(f"Executing: {' '.join(ssh_cmd)}")
    try:
        result = subprocess.run(ssh_cmd, capture_output=True, text=True)
        print("STDOUT:")
        print(result.stdout)
        print("STDERR:")
        print(result.stderr)
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_ssh_command(sys.argv[1])
    else:
        run_ssh_command("ls -la")
