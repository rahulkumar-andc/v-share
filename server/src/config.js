import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '..', '.env') });

const config = {
    port: parseInt(process.env.PORT, 10) || 3001,
    nodeEnv: process.env.NODE_ENV || 'development',

    aws: {
        region: process.env.AWS_REGION || 'ap-south-1',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        bucketName: process.env.S3_BUCKET_NAME,
        endpoint: process.env.S3_ENDPOINT || undefined,
    },

    upload: {
        maxSizeMB: parseInt(process.env.MAX_UPLOAD_SIZE_MB, 10) || 20,
        maxFilesPerSession: parseInt(process.env.MAX_FILES_PER_SESSION, 10) || 100,
        maxActiveSessions: parseInt(process.env.MAX_ACTIVE_SESSIONS, 10) || 1000,
        get maxSizeBytes() {
            return this.maxSizeMB * 1024 * 1024;
        },
    },

    allowedOrigins: process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
        : ['https://villen.me', 'https://www.villen.me'],

    link: {
        expiryMinutes: parseInt(process.env.LINK_EXPIRY_MINUTES, 10) || 30,
        get expirySeconds() {
            return this.expiryMinutes * 60;
        },
    },
};

export default config;
