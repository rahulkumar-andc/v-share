const API_BASE = '/api';

/**
 * Initialize a batch upload session.
 * @param {Array<{name: string, size: number, type: string, relativePath: string}>} filesMetadata
 * @param {boolean} burnAfterReading - Whether to destroy link after view
 * @returns {Promise<{ sessionId: string, shareUrl: string, presignedUrls: Array, expiresAt: string }>}
 */
export async function initUpload(filesMetadata, burnAfterReading = false) {
    const response = await fetch(`${API_BASE}/upload/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: filesMetadata, burnAfterReading }),
    });

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Upload initialization failed (${response.status})`);
    }

    return response.json();
}

/**
 * Upload a file to S3 using a pre-signed PUT URL.
 * @param {string} presignedUrl - The pre-signed PUT URL.
 * @param {File} file - The file to upload.
 * @param {function} onProgress - Progress callback (0-100).
 * @param {AbortSignal} signal - Abort signal for cancellation.
 * @returns {Promise<void>}
 */
export function uploadFileToS3(presignedUrl, file, onProgress, signal) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', presignedUrl, true);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

        if (signal) {
            signal.addEventListener('abort', () => {
                xhr.abort();
                reject(new DOMException('Upload aborted', 'AbortError'));
            });
        }

        xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable && onProgress) {
                const percent = Math.round((event.loaded / event.total) * 100);
                onProgress(percent);
            }
        });

        xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
            } else {
                reject(new Error(`Upload failed with status ${xhr.status}`));
            }
        });

        xhr.addEventListener('error', () => {
            reject(new Error('Network error during upload. Please check your connection.'));
        });

        xhr.addEventListener('timeout', () => {
            reject(new Error('Upload timed out. Please try again.'));
        });

        xhr.timeout = 120000; // 2 minute timeout per file
        xhr.send(file);
    });
}

const inFlightShares = new Map();

/**
 * Fetch share metadata (deduplicates concurrent StrictMode mounts).
 * @param {string} uuid - Session UUID.
 * @returns {Promise<{sessionId, files, totalSize, fileCount, createdAt, expiresAt, remainingSeconds, burnToken?}>}
 */
export async function getShare(uuid) {
    if (inFlightShares.has(uuid)) {
        return inFlightShares.get(uuid);
    }

    const reqPromise = (async () => {
        const response = await fetch(`${API_BASE}/share/${uuid}`);

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            if (response.status === 404) {
                throw new Error(data.message || 'This share link has expired or does not exist.');
            }
            throw new Error(data.message || `Failed to load share (${response.status})`);
        }

        return response.json();
    })().finally(() => {
        setTimeout(() => inFlightShares.delete(uuid), 250);
    });

    inFlightShares.set(uuid, reqPromise);
    return reqPromise;
}

export default { initUpload, uploadFileToS3, getShare };
