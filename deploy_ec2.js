const { spawn } = require('child_process');

const keyPath = process.env.SSH_KEY_PATH;
const userHost = process.env.EC2_HOST;

if (!keyPath || !userHost) {
    console.error('Missing required env vars: SSH_KEY_PATH and EC2_HOST (e.g. ubuntu@<host>)');
    process.exit(1);
}

async function runSSH(cmd) {
    return new Promise((resolve, reject) => {
        const ssh = spawn('ssh', [
            '-i', keyPath,
            '-o', 'StrictHostKeyChecking=accept-new',
            userHost,
            cmd
        ], { stdio: 'inherit', shell: false });

        ssh.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`Exit code ${code}`));
        });
        ssh.on('error', (err) => reject(err));
    });
}

async function deploy() {
    try {
        console.log('--- Phase 1: Verify EC2 & Install Node.js ---');
        await runSSH('sudo apt-get update && sudo apt-get install -y ca-certificates curl gnupg && sudo mkdir -p /etc/apt/keyrings && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg && NODE_MAJOR=20 && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_$NODE_MAJOR.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list && sudo apt-get update && sudo apt-get install nodejs -y');

        console.log('--- Phase 2: Install Nginx & Certbot ---');
        await runSSH('sudo apt-get install -y nginx certbot python3-certbot-nginx');

        console.log('--- Deployment Complete ---');
    } catch (err) {
        console.error('Deployment Failed:', err);
    }
}

deploy();
