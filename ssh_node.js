const { spawn } = require('child_process');
const fs = require('fs');

const keyPath = '/home/villen/Downloads/villenshare.pem';
const userHost = 'ubuntu@100.54.65.225';
const command = process.argv[2] || 'ls -la';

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
    '-o', 'StrictHostKeyChecking=no',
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
