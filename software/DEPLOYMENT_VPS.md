# Warraich Motors Hub Staff Portal — VPS Deployment Guide

This guide explains how to deploy the standalone **Warraich Motors Hub Management Software** on your VPS for the subdomain:
**`portal.warraichmotorsgujrat.com`**

---

## 1. Domain & DNS Configuration

Before setting up the VPS, point your subdomain DNS to your VPS IP address:

| Record Type | Host / Name | Value / Destination | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `portal` (or `portal.warraichmotorsgujrat.com`) | `YOUR_VPS_PUBLIC_IP` | 300 / Auto |

> *Tip: Allow 5-15 minutes for DNS propagation.* You can verify by running:
> ```bash
> ping portal.warraichmotorsgujrat.com
> ```

---

## 2. Option A: Automated One-Command Installation (Recommended)

Connect to your VPS via SSH and run:

```bash
# 1. Clone or upload the 'software' folder to your VPS:
git clone <YOUR_GIT_REPO_URL> /var/www/warraich-portal
cd /var/www/warraich-portal/software

# 2. Make the installer script executable and run it:
chmod +x setup-vps.sh
./setup-vps.sh
```

The script will automatically:
1. Install Node.js 20 LTS, build tools, Nginx, PM2, and Certbot.
2. Install npm dependencies and compile the Next.js production build.
3. Configure PM2 for automatic system startup and zero-downtime clustering.
4. Set up Nginx reverse proxy routing traffic from `portal.warraichmotorsgujrat.com` to `127.0.0.1:3000`.
5. Obtain a free SSL certificate from Let's Encrypt and enforce HTTPS.

---

## 3. Option B: Manual Step-by-Step Installation (PM2 + Nginx)

If you prefer to configure everything manually:

### Step 1: Install Node.js 20 & PM2
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx build-essential
sudo npm install -g pm2
pm2 startup systemd
```

### Step 2: Upload Software Files to VPS
```bash
sudo mkdir -p /var/www/warraich-portal
sudo chown -R $USER:$USER /var/www/warraich-portal

# Copy the contents of this 'software' folder to /var/www/warraich-portal
cd /var/www/warraich-portal
```

### Step 3: Configure Environment Variables
```bash
cp .env.example .env
nano .env
```
Ensure your `DATABASE_URL` matches your Neon PostgreSQL database so that bookings submitted on the main website immediately reflect in the portal.

### Step 4: Install Dependencies & Build
```bash
npm install
npx prisma generate
npm run build
```

### Step 5: Start with PM2
```bash
pm2 start ecosystem.config.js
pm2 save
```

### Step 6: Configure Nginx & SSL
```bash
sudo cp nginx-portal.conf /etc/nginx/sites-available/portal.warraichmotorsgujrat.com
sudo ln -sf /etc/nginx/sites-available/portal.warraichmotorsgujrat.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Issue Let's Encrypt SSL Certificate:
sudo certbot --nginx -d portal.warraichmotorsgujrat.com
```

---

## 4. Option C: Docker Deployment (Containerized)

If your VPS runs Docker:

```bash
cd /var/www/warraich-portal

# Configure .env
cp .env.example .env

# Build and start container in background
docker compose up -d --build
```
The portal container will listen on port `3000` and automatically restart if rebooted.

---

## 5. Portal Access & Staff Accounts

Once deployed, visit:
**`https://portal.warraichmotorsgujrat.com`**

Log in using your administrator or staff credentials:
- **Admin**: `admin@warraichmotors.pk` / `Admin@12345`
- **Staff**: `staff@warraichmotors.pk` / `Staff@12345`

---

## 6. Maintenance & Management Cheatsheet

| Task | Command |
| :--- | :--- |
| **Check Portal Status** | `pm2 status` |
| **View Live Real-Time Logs** | `pm2 logs warraich-portal` |
| **Restart Portal** | `pm2 restart warraich-portal` |
| **Reload after Git Pull** | `git pull && npm install && npx prisma generate && npm run build && pm2 reload warraich-portal` |
| **Test Nginx Config** | `sudo nginx -t` |
| **Restart Nginx** | `sudo systemctl restart nginx` |
| **Renew SSL Certificate** | `sudo certbot renew` |
