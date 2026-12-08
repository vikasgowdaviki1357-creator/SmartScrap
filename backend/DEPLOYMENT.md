# Smart Scrap Backend — Production Deployment Guide

This guide documents deploying the Smart Scrap Express.js REST API to a production cloud environment (e.g., Render, Railway, or AWS) connected to MongoDB Atlas.

---

## 1. Prerequisites

1. **MongoDB Atlas Cluster**:
   - Create a free or dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - In **Network Access**, add IP `0.0.0.0/0` (allow access from anywhere) or specific cloud provider egress IPs.
   - In **Database Access**, create a user with `readWriteAnyDatabase` privileges.
   - Obtain connection string: `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/smartscrap?retryWrites=true&w=majority`.

2. **Node.js Environment**:
   - Engine: Node.js 18+ (tested on Node.js 20 & 24).

---

## 2. Environment Variables Configuration

| Variable | Description | Required | Example |
|:---|:---|:---:|:---|
| `PORT` | Listening port for Express | No (default 5000/10000) | `10000` |
| `NODE_ENV` | Runtime environment | Yes | `production` |
| `MONGODB_URI` | MongoDB Atlas SRV URI | Yes | `mongodb+srv://user:pass@cluster.mongodb.net/smartscrap?retryWrites=true&w=majority` |
| `JWT_SECRET` | 32+ character cryptographic secret | Yes | `e8f498b92837419...` |
| `JWT_EXPIRES_IN` | JWT lifetime | No (default `7d`) | `7d` |
| `ALLOWED_ORIGINS` | CORS whitelist comma-separated | Yes | `https://smartscrap.in,exp://localhost:8081` |
| `RAZORPAY_KEY_ID` | Razorpay Merchant Key ID | For online payouts | `rzp_live_xxxxxxxxxxxxxx` |
| `RAZORPAY_KEY_SECRET` | Razorpay Merchant Key Secret | For online payouts | `xxxxxxxxxxxxxxxxxxxxxxxx` |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook verification secret | For webhooks | `xxxxxxxxxxxxxxxxxxxxxxxx` |

---

## 3. Deploying to Render

1. Connect your GitHub repository to [Render Dashboard](https://dashboard.render.com).
2. Choose **New Web Service** and select this repository.
3. Configure settings:
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node src/index.js`
   - **Health Check Path**: `/health`
4. In **Environment Variables**, add the values from table above.
5. Click **Create Web Service**.

Alternatively, Render can automatically parse [render.yaml](./render.yaml).

---

## 4. Initial Database Seeding

After deploying the backend to production, run the seed script once to populate categories and initial data:

```bash
# In your local workstation or via Render SSH Console:
MONGODB_URI="<YOUR_PRODUCTION_ATLAS_URI>" node src/utils/seed.js
```

---

## 5. Verifying Deployment Health

Once the cloud service is active, test the health check endpoint:

```bash
curl -i https://your-backend-domain.onrender.com/health
```

Expected response:
```json
{
  "status": "ok",
  "service": "SmartScrap API",
  "database": "connected",
  "uptimeSeconds": 142,
  "timestamp": "2026-11-06T15:35:00.000Z"
}
```

---

## 6. Updating the Android Mobile Application

Set the production backend URL in your mobile build by setting `EXPO_PUBLIC_API_URL`:

```bash
# EAS Build with production URL
EXPO_PUBLIC_API_URL="https://your-backend-domain.onrender.com/api" npx eas-cli build --profile preview --platform android
```

