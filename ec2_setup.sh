#!/bin/bash
# VillenShare EC2 Deployment Script
set -e

echo "--- 1. Updating System & Installing Dependencies ---"
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg nginx certbot python3-certbot-nginx

echo "--- 2. Installing Node.js 20 ---"
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list
sudo apt-get update
sudo apt-get install -y nodejs

echo "--- 3. Verifying Installation ---"
node -v
npm -v
nginx -v

echo "--- 4. Setup Complete ---"
echo "Next step: I will push the codebase and configure Nginx."
