import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import config from '../config.js';

const s3Client = new S3Client({
    region: config.aws.region,
    credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
    },
});

/**
 * Generate a pre-signed PUT URL for uploading a file to S3.
 * @param {string} key - The S3 object key (path).
 * @param {string} contentType - MIME type of the file.
 * @param {number} expiresIn - URL expiry in seconds.
 * @returns {Promise<string>} Pre-signed PUT URL.
 */
export async function generatePresignedPutUrl(key, contentType, expiresIn = config.link.expirySeconds) {
    const command = new PutObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
        ContentType: contentType,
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
    const command = new GetObjectCommand({
        Bucket: config.aws.bucketName,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${encodeURIComponent(originalName)}"`,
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

    const command = new DeleteObjectsCommand({
        Bucket: config.aws.bucketName,
        Delete: {
            Objects: keys.map(key => ({ Key: key })),
            Quiet: true,
        },
    });

    try {
        await s3Client.send(command);
        console.log(`[S3] Successfully deleted ${keys.length} burned/expired objects.`);
    } catch (error) {
        console.error(`[S3] Error deleting objects:`, error);
    }
}

export default { generatePresignedPutUrl, generatePresignedGetUrl, getFileStream, deleteFilesFromS3 };
