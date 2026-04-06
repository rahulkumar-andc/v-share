const { spawn } = require('child_process');
const fs = require('fs');

const keyPath = process.env.SSH_KEY_PATH;
const userHost = process.env.EC2_HOST;
const command = process.argv[2] || 'ls -la';

if (!keyPath || !userHost) {
    console.error('Error: Set SSH_KEY_PATH and EC2_HOST environment variables.');
    process.exit(1);
}

console.log(`Checking if key exists at ${keyPath}...`);
if (!fs.existsSync(keyPath)) {
    console.error('Error: Key file not found.');
    process.exit(1);
}

// Try to set permissions using fs.chmodSync
try {
    fs.chmodSync(keyPath, 0o400);
    console.log('Permissions set to 400 on key file.');
} catch (err) {
    console.warn('Warning: Could not set permissions:', err.message);
}

console.log(`Spawning SSH: ssh -i ${keyPath} ${userHost} "${command}"`);

const child = spawn('ssh', [
    '-i', keyPath,
    '-o', 'StrictHostKeyChecking=accept-new',
    userHost,
    command
], {
    stdio: 'inherit',
    shell: false
});

child.on('close', (code) => {
    console.log(`SSH process exited with code ${code}`);
});

child.on('error', (err) => {
    console.error('Failed to start SSH:', err);
});
