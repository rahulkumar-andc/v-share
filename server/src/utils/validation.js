const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MIME_REGEX = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i;
const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f]/;

function badRequest(message) {
    const err = new Error(message);
    err.statusCode = 400;
    return err;
}

export function isValidUuid(value) {
    return typeof value === 'string' && UUID_REGEX.test(value);
}

/**
 * Validate and normalize a single filename (no directory separators or traversal).
 */
export function sanitizeFileName(rawName) {
    if (typeof rawName !== 'string') {
        throw badRequest('File name must be a string.');
    }

    const trimmed = rawName.trim();
    if (!trimmed || trimmed.length > 255) {
        throw badRequest('File name must be between 1 and 255 characters.');
    }
    if (CONTROL_CHARS_REGEX.test(trimmed) || trimmed.includes('/') || trimmed.includes('\\')) {
        throw badRequest(`Invalid file name "${trimmed}".`);
    }
    if (trimmed === '.' || trimmed === '..') {
        throw badRequest(`Invalid file name "${trimmed}".`);
    }

    return trimmed;
}

/**
 * Validate and normalize a relative file path for S3 keys and ZIP archive entries.
 * Blocks absolute paths, backslashes, control characters, and '.' / '..' traversal segments.
 */
export function sanitizeRelativePath(rawPath, fallbackName) {
    const candidate = rawPath === undefined || rawPath === null || rawPath === ''
        ? fallbackName
        : rawPath;

    if (typeof candidate !== 'string') {
        throw badRequest('relativePath must be a string.');
    }

    if (CONTROL_CHARS_REGEX.test(candidate)) {
        throw badRequest('Invalid control characters in file path.');
    }

    const normalized = candidate.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!normalized || normalized.length > 1024) {
        throw badRequest('File path must be between 1 and 1024 characters.');
    }

    const segments = normalized.split('/');
    for (const seg of segments) {
        if (!seg || seg === '.' || seg === '..' || seg.length > 255) {
            throw badRequest(`Unsafe or invalid path segment in "${candidate}".`);
        }
    }

    return segments.join('/');
}

/**
 * Normalize Content-Type to a safe MIME type string.
 */
export function sanitizeContentType(rawType) {
    if (typeof rawType !== 'string') return 'application/octet-stream';
    const base = rawType.split(';')[0].trim();
    if (!base || base.length > 128 || !MIME_REGEX.test(base)) {
        return 'application/octet-stream';
    }
    return base.toLowerCase();
}
