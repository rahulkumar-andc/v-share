import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import config from '../config.js';

const s3Client = new S3Client({
    region: config.aws.region,
    credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
    },
    ...(config.aws.endpoint && {
        endpoint: config.aws.endpoint,
        forcePathStyle: true,
    }),
});

/**
 * Generate a pre-signed PUT URL for uploading a file to S3.
 * Enforces exact ContentLength so clients cannot bypass upload size limits.
 * @param {string} key - The S3 object key (path).
 * @param {string} contentType - MIME type of the file.
 * @param {number} contentLength - Exact expected file size in bytes.
 * @param {number} expiresIn - URL expiry in seconds.
 * @returns {Promise<string>} Pre-signed PUT URL.
 */
export async function generatePresignedPutUrl(key, contentType, contentLength, expiresIn = config.link.expirySeconds) {
    if (!Number.isInteger(contentLength) || contentLength <= 0) {
        throw new Error('Invalid contentLength for pre-signed PUT URL.');
    }

    const command = new PutObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
    });

    return getSignedUrl(s3Client, command, { expiresIn });
}

/**
 * Generate a pre-signed GET URL for downloading a file from S3.
 * @param {string} key - The S3 object key (path).
 * @param {string} originalName - Original filename for Content-Disposition.
 * @param {number} expiresIn - URL expiry in seconds.
 * @returns {Promise<string>} Pre-signed GET URL.
 */
export async function generatePresignedGetUrl(key, originalName, expiresIn = config.link.expirySeconds) {
    const safeAsciiName = String(originalName || 'download')
        .replace(/[\x00-\x1f\x7f"\\/;]/g, '_')
        .slice(0, 200) || 'download';
    const encodedName = encodeURIComponent(String(originalName || 'download'));

    const command = new GetObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${safeAsciiName}"; filename*=UTF-8''${encodedName}`,
    });

    return getSignedUrl(s3Client, command, { expiresIn });
}

/**
 * Get a readable stream for a file from S3.
 * @param {string} key - The S3 object key (path).
 * @returns {Promise<ReadableStream>} A promise that resolves to the readable file stream.
 */
export async function getFileStream(key) {
    const command = new GetObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
    });

    const response = await s3Client.send(command);
    return response.Body;
}

/**
 * Delete an array of S3 object keys.
 * @param {string[]} keys - Array of S3 keys to delete.
 */
export async function deleteFilesFromS3(keys) {
    if (!keys || keys.length === 0) return;

    const BATCH_SIZE = 1000; // AWS DeleteObjects API cap
    for (let i = 0; i < keys.length; i += BATCH_SIZE) {
        const batch = keys.slice(i, i + BATCH_SIZE);
        const command = new DeleteObjectsCommand({
            Bucket: config.aws.bucketName,
            Delete: {
                Objects: batch.map(key => ({ Key: key })),
                Quiet: true,
            },
        });

        try {
            await s3Client.send(command);
            console.log(`[S3] Successfully deleted ${batch.length} burned/expired objects.`);
        } catch (error) {
            console.error(`[S3] Error deleting objects:`, error);
        }
    }
}

export default { generatePresignedPutUrl, generatePresignedGetUrl, getFileStream, deleteFilesFromS3 };
