#!/bin/bash

# Update and install Node.js
echo "Updating system..."
sudo apt-get update -y
sudo apt-get install -y curl

echo "Installing Node.js..."
# Using NodeSource for newer Node versions (v18 LTS)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

echo "Installing PM2..."
sudo npm install -g pm2

echo "Installing Dependencies..."
npm install

echo "Starting Application..."
pm2 start ecosystem.config.js
pm2 save
pm2 startup | tail -n 1 | sudo bash
