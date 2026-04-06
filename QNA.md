# VillenShare: Technical Q&A 🎓

This document contains potential questions and answers for technical interviews or project presentations.

## 1. Project Architecture

**Q: describe the overall architecture of your application.**
**A:** VillenShare follows a **Cloud-to-Local Bridge** architecture. The frontend (React) communicates with a Node.js/Express backend. We use AWS S3 for storage. The most critical design decision was using **Pre-signed URLs**, allowing direct client-to-cloud communication for file data, which saves server bandwidth and improves security.

**Q: Why did you choose Node.js for the backend?**
**A:** Node.js is ideal for I/O intensive tasks like managing file metadata and communicating with AWS APIs. Its asynchronous nature allows it to handle many concurrent users requesting share links without blocking.

---

## 2. Technical Implementation

**Q: How do you preserve the folder structure during an upload?**
**A:** We use the `webkitRelativePath` attribute available on file inputs when the `directory` attribute is enabled. This allows us to capture the relative path of every file within a selected folder. This path is then stored as the S3 Object Key, effectively recreating the folder structure in the cloud.

**Q: How does the "Burn After Reading" feature work?**
**A:** When a user accesses a share link marked as "Burn After Reading," the backend first retrieves the file list and then **immediately deletes** the metadata and the actual files from S3 (or marks them for deletion). This ensures that a second attempt to access the link will fail.

**Q: How do you handle large file uploads without crashing the server?**
**A:** Since we use **Pre-signed S3 URLs**, the files never pass through our server. The client uploads directly to S3. This means our server only handles small JSON requests, making it extremely scalable for any file size.

---

## 3. Security & Privacy

**Q: How secure are the share links?**
**A:** We use **UUID v4** (Universally Unique Identifiers) for session IDs. These are 128-bit random strings that are virtually impossible to guess or brute-force. Additionally, all data is encrypted in transit via SSL (Let's Encrypt).

**Q: What happens if someone tries to access an expired link?**
**A:** Our backend checks the `expiresAt` timestamp in the database/memory. If the current time is past the expiration, we return a `404 Not Found` error and do not provide the S3 download links.

---

## 4. Deployment & Infrastructure

**Q: Why use Nginx instead of just running the Node.js server directly?**
**A:** Nginx acts as a **Reverse Proxy**. It handles SSL termination (HTTPS), serves static frontend assets much faster than Node.js could, and provides an extra layer of security and load balancing.

**Q: How is the app kept running 24/7?**
**A:** We use **PM2** (Process Manager 2). If the Node.js process crashes due to an error or a server reboot, PM2 automatically restarts it immediately.

---

## 5. Challenges & Future Improvements

**Q: What was the biggest challenge you faced?**
**A:** Managing the **asynchronous nature of multiple file uploads**. We implemented a progress tracking system using `XMLHttpRequest.upload` to give users real-time feedback for every individual file in a batch.

**Q: What features would you add next?**
**A:** I would implement **End-to-End Encryption (E2EE)** where files are encrypted in the browser before upload, and **User Accounts** for managing persistent shares.

---

## 6. AWS & Cloud Computing (Subject Focus) ☁️

**Q: Why use Amazon S3 instead of just storing files on the EC2's local hard drive (EBS)?**
**A:** This is about **Decoupling**. S3 is designed for **99.999999999% (11 9's) of durability**. If the EC2 instance crashes or is terminated, the files in S3 remain safe. S3 also scales infinitely and is much cheaper for storing large amounts of unstructured data compared to high-performance SSD storage on EC2.

**Q: What are AWS Security Groups, and why are they important in your project?**
**A:** Security Groups act as a **Virtual Firewall** for the EC2 instance. In this project, we specifically allow inbound traffic only on ports **22 (SSH)**, **80 (HTTP)**, and **443 (HTTPS)**. This follows the **Principle of Least Privilege**, ensuring all other ports are closed to prevent unauthorized access.

**Q: Explain the concept of 'Scalability' using your project as an example.**
**A:** VillenShare handles scalability in two ways:
1. **Performance Scalability**: By using Pre-signed URLs, the heavy lifting (file upload/download) is offloaded to AWS S3. Our Node.js server only handles light JSON traffic, allowing it to support thousands of concurrent users on a single small instance.
2. **Storage Scalability**: Amazon S3 automatically manages the storage layer, so we never have to worry about "running out of disk space" as the number of shared files grows.

**Q: What is the benefit of using an Elastic IP for your EC2 instance?**
**A:** An Elastic IP provides a **Static IPv4 address**. Without it, every time the EC2 instance is stopped and started, it might get a different IP, which would break our DNS records and SSL certificate (linked to `villen.me`). 

**Q: How did you ensure the security of your AWS credentials?**
**A:** In a production environment, I would use **IAM Roles** attached to the EC2 instance so that the server can access S3 without needing any hardcoded keys. For this demonstration, I used `.env` files which are excluded from the repository via `.gitignore` to prevent secret leakage.

**Q: How does 'Pay-as-you-go' apply to this project?**
**A:** With AWS, we only pay for the **Compute time** (EC2 per second), **Storage volume** (S3 per GB), and **Data Transfer** (OUT from AWS). This makes it highly cost-effective for a startup project like VillenShare.
