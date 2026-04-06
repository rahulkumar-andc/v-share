import { v4 as uuidv4 } from 'uuid';
import config from '../config.js';
import { deleteFilesFromS3 } from './s3.service.js';
import { sanitizeFileName, sanitizeRelativePath, sanitizeContentType } from '../utils/validation.js';

/** @type {Map<string, SessionData>} */
const sessions = new Map();

/**
 * @typedef {Object} FileEntry
 * @property {string} name - Original filename.
 * @property {string} relativePath - Path relative to selected folder root.
 * @property {number} size - File size in bytes.
 * @property {string} type - MIME content type.
 * @property {string} s3Key - S3 object key.
 */

/**
 * @typedef {Object} SessionData
 * @property {string} id - UUID session identifier.
 * @property {FileEntry[]} files - Array of file entries.
 * @property {number} totalSize - Total size of all files in bytes.
 * @property {number} fileCount - Number of files in the session.
 * @property {Date} createdAt - Session creation timestamp.
 * @property {number} expiresAt - Session expiry timestamp (milliseconds since epoch).
 * @property {boolean} burnAfterReading - Whether the session should be destroyed after first view.
 * @property {boolean} isBurning - Whether the session is currently in the process of being burned.
 */

/**
 * Create a new upload session.
 * @param {Array<{name: string, size: number, type: string, relativePath: string}>} files
 * @param {boolean} burnAfterReading - Whether to destroy the session after viewing
 * @returns {Object} Session metadata including pre-signed URLs
 * @throws {Error} If total size exceeds the limit.
 */
export function createSession(files, burnAfterReading = false) {
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);

    if (totalSize > config.upload.maxSizeBytes) {
        const error = new Error(
            `Total upload size (${(totalSize / 1024 / 1024).toFixed(2)}MB) exceeds the ${config.upload.maxSizeMB}MB limit.`
        );
        error.statusCode = 413;
        throw error;
    }

    if (!files.length) {
        const error = new Error('No files provided.');
        error.statusCode = 400;
        throw error;
    }

    if (files.length > config.upload.maxFilesPerSession) {
        const error = new Error(`Too many files (max ${config.upload.maxFilesPerSession}).`);
        error.statusCode = 400;
        throw error;
    }

    // Evict expired sessions before enforcing active session cap
    if (sessions.size >= config.upload.maxActiveSessions) {
        const nowMs = Date.now();
        const expiredKeys = [];
        for (const [id, s] of sessions) {
            if (nowMs > s.expiresAt) {
                deleteSession(id);
                for (const f of s.files) expiredKeys.push(f.s3Key);
            }
        }
        if (expiredKeys.length > 0) {
            deleteFilesFromS3(expiredKeys).catch(() => {});
        }
        if (sessions.size >= config.upload.maxActiveSessions) {
            const error = new Error('Server is temporarily at capacity. Please try again later.');
            error.statusCode = 503;
            throw error;
        }
    }

    const sessionId = uuidv4();
    const now = new Date();
    const seenPaths = new Set();

    const sanitizedFiles = files.map(f => {
        const safeName = sanitizeFileName(f.name);
        const safeRelativePath = sanitizeRelativePath(f.relativePath, safeName);
        if (seenPaths.has(safeRelativePath)) {
            const err = new Error(`Duplicate relativePath "${safeRelativePath}" in upload payload.`);
            err.statusCode = 400;
            throw err;
        }
        seenPaths.add(safeRelativePath);

        return {
            name: safeName,
            size: f.size,
            type: sanitizeContentType(f.type),
            relativePath: safeRelativePath,
            s3Key: `shares/${sessionId}/${safeRelativePath}`,
        };
    });

    const sessionData = {
        uuid: sessionId,
        files: sanitizedFiles,
        createdAt: now,
        expiresAt: now.getTime() + (config.link.expiryMinutes * 60 * 1000),
        totalSize,
        fileCount: sanitizedFiles.length,
        burnAfterReading,
        isBurning: false,
        burnToken: null,
        zipDownloaded: false,
        burnTimer: null,
    };

    sessions.set(sessionId, sessionData);
    return { session: sessionData };
}

/**
 * Fetch a session by its UUID.
 * @param {string} uuid
 * @returns {Object|null} Session data, or null if expired/not found
 */
export function getSession(uuid) {
    const session = sessions.get(uuid);
    if (!session) return null;

    if (Date.now() > session.expiresAt) {
        sessions.delete(uuid);
        const keys = session.files.map(f => f.s3Key);
        deleteFilesFromS3(keys).catch(() => {});
        return null;
    }

    return session;
}

/**
 * Manually delete a session from memory.
 * @param {string} uuid
 */
export function deleteSession(uuid) {
    const session = sessions.get(uuid);
    if (session?.burnTimer) {
        clearTimeout(session.burnTimer);
        session.burnTimer = null;
    }
    sessions.delete(uuid);
}

/**
 * Clean up expired sessions and their S3 objects. Runs periodically.
 */
export async function cleanupExpiredSessions() {
    const now = Date.now();
    const expiredKeys = [];

    for (const [id, session] of sessions) {
        if (now > session.expiresAt) {
            sessions.delete(id);
            for (const f of session.files) {
                expiredKeys.push(f.s3Key);
            }
        }
    }

    if (expiredKeys.length > 0) {
        await deleteFilesFromS3(expiredKeys);
    }
}

// Run cleanup every 5 minutes
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
setInterval(cleanupExpiredSessions, CLEANUP_INTERVAL_MS).unref();

export default { createSession, getSession, cleanupExpiredSessions };
