#!/bin/bash
# ==============================================================================
# WARRAICH MOTORS HUB STAFF PORTAL - VPS QUICK INSTALLER (Ubuntu/Debian)
# Domain: portal.warraichmotorsgujrat.com
# ==============================================================================

set -e

echo "=========================================================="
echo " Starting Warraich Motors Portal VPS Setup"
echo " Target Subdomain: portal.warraichmotorsgujrat.com"
echo "=========================================================="

# 1. Update system
echo "--> Updating system packages..."
sudo apt update && sudo apt upgrade -y

# 2. Install Node.js 20 LTS & Build Tools
if ! command -v node &> /dev/null; then
    echo "--> Installing Node.js 20.x LTS..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs build-essential
else
    echo "--> Node.js is already installed: $(node -v)"
fi

# 3. Install PM2 process manager
if ! command -v pm2 &> /dev/null; then
    echo "--> Installing PM2 globally..."
    sudo npm install -g pm2
    sudo pm2 startup systemd -u $USER --hp $HOME
fi

# 4. Install Nginx and Certbot (SSL)
echo "--> Installing Nginx & Certbot..."
sudo apt install -y nginx certbot python3-certbot-nginx

# 5. Project Dependencies & Build
echo "--> Installing project dependencies..."
npm install

echo "--> Generating Prisma Client..."
npx prisma generate

if [ ! -f .env ]; then
    echo "--> Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠️ NOTE: Please edit .env with your actual DATABASE_URL and secrets!"
fi

echo "--> Building Next.js application..."
npm run build

# 6. Setup PM2 Process
echo "--> Starting Portal with PM2..."
pm2 start ecosystem.config.js || pm2 restart warraich-portal
pm2 save

# 7. Configure Nginx
echo "--> Setting up Nginx reverse proxy..."
sudo cp nginx-portal.conf /etc/nginx/sites-available/portal.warraichmotorsgujrat.com
sudo ln -sf /etc/nginx/sites-available/portal.warraichmotorsgujrat.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# 8. Obtain SSL certificate (Let's Encrypt)
echo "--> Attempting SSL certificate acquisition with Certbot..."
sudo certbot --nginx -d portal.warraichmotorsgujrat.com --non-interactive --agree-tos -m warraichmotorsgujrat@gmail.com --redirect || {
    echo "⚠️ Certbot could not verify domain yet. Ensure DNS A record for portal.warraichmotorsgujrat.com points to this VPS IP!"
}

echo "=========================================================="
echo " ✅ Warraich Motors Hub Staff Portal successfully setup!"
echo " Portal URL: https://portal.warraichmotorsgujrat.com"
echo " Local Port: http://127.0.0.1:3000"
echo " Check Status: pm2 status"
echo " View Logs: pm2 logs warraich-portal"
echo "=========================================================="
