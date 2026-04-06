# VillenShare 🚀

**VillenShare** is a lightweight, secure, and anonymous file-sharing platform that allows users to bridge files from any cloud-connected browser directly to a folder-structured download. It features "Burn after Reading" links, automatic expiration, and instant QR code sharing.

## 🌐 Live Demo
[https://villen.me](https://villen.me)

## ✨ Features

- **📂 Folder Structure Preservation**: Upload entire directories while maintaining nested folder hierarchies using the `webkitRelativePath` API.
- **🔥 Burn After Reading**: One-time access links that self-destruct after the first successful view.
- **⏱️ Auto-Expiration**: Shares automatically expire after 24 hours (configurable).
- **📱 QR Code Sharing**: Instant mobile access via dynamically generated QR codes.
- **🔒 Secure S3 Integration**: Direct-to-S3 uploads using pre-signed URLs to ensure file data never touches the application server.
- **🎨 Premium UI**: Modern, responsive dark-mode interface built with Tailwind CSS.

## 🛠️ Tech Stack

### Frontend
- **React (Vite)**: Fast, modern UI framework.
- **Tailwind CSS**: Utility-first styling for a premium look.
- **Heroicons**: Sleek, consistent iconography.
- **QRcode.react**: Dynamic QR code generation.

### Backend
- **Node.js & Express**: Scalable server-side logic.
- **AWS SDK (v3)**: Integration with Amazon S3.
- **UUID**: Secure, non-sequential session identifiers.

### Infrastructure
- **AWS EC2**: Hosted on an Ubuntu-based instance.
- **NGINX**: High-performance reverse proxy and static file server.
- **Certbot (Let's Encrypt)**: Full SSL/TLS encryption.
- **PM2**: Process management for 100% uptime.

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v18+)
- AWS Account (S3 Bucket)

### Local Development

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd VillenShare
   ```

2. **Setup Server**:
   ```bash
   cd server
   cp .env.example .env
   # Fill in your AWS credentials in .env
   npm install
   npm start
   ```

3. **Setup Client**:
   ```bash
   cd ../client
   npm install
   npm run dev
   ```

## 🛡️ Security Architecture

The application uses **Pre-signed URLs** for both uploads and downloads. This means:
1. The browser requests a temporary permission from the backend.
2. The browser uploads/downloads files **directly** to/from AWS S3.
3. This reduces server load and ensures that sensitive file content never passes through the application server's memory.

---
*Created by [Villen](https://github.com/villenbhai001)*
