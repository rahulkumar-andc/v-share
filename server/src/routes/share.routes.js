import { Router } from 'express';
import crypto from 'crypto';
import archiver from 'archiver';
import { getSession, deleteSession } from '../services/session.service.js';
import { generatePresignedGetUrl, getFileStream, deleteFilesFromS3 } from '../services/s3.service.js';
import { isValidUuid, sanitizeRelativePath } from '../utils/validation.js';

const router = Router();
const BURN_GRACE_MS = 5 * 60 * 1000;

function tokensMatch(provided, expected) {
    if (typeof provided !== 'string' || typeof expected !== 'string') return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function initiateBurn(session, uuid) {
    if (session.isBurning) return;
    session.isBurning = true;
    session.burnToken = crypto.randomBytes(24).toString('hex');
    console.log(`[BURN] Session ${uuid} opened. Initiating 5-minute self-destruct sequence...`);

    session.burnTimer = setTimeout(async () => {
        console.log(`[BURN] Executing hard delete for session ${uuid}`);
        deleteSession(uuid);
        const keys = session.files.map(f => f.s3Key);
        await deleteFilesFromS3(keys);
    }, BURN_GRACE_MS);
    if (typeof session.burnTimer.unref === 'function') {
        session.burnTimer.unref();
    }
}

router.param('uuid', (req, res, next, uuid) => {
    if (!isValidUuid(uuid)) {
        return res.status(400).json({ error: 'Bad Request', message: 'Invalid share ID format.' });
    }
    next();
});

/**
 * GET /api/share/:uuid
 * Retrieve share metadata and pre-signed download URLs.
 */
router.get('/:uuid', async (req, res, next) => {
    try {
        const { uuid } = req.params;
        const session = getSession(uuid);

        if (!session) {
            return res.status(404).json({
                error: 'Not found',
                message: 'This share link has expired or does not exist.',
            });
        }

        const remainingMs = session.expiresAt - Date.now();
        const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));

        if (session.burnAfterReading) {
            if (session.isBurning) {
                return res.status(410).json({
                    error: 'Gone',
                    message: 'This secure link has already been opened by a recipient and has successfully self-destructed.',
                });
            }
            initiateBurn(session, uuid);
        }

        const urlTtlSeconds = session.burnAfterReading
            ? Math.max(1, Math.min(remainingSeconds, Math.floor(BURN_GRACE_MS / 1000)))
            : Math.max(1, remainingSeconds);

        // Generate pre-signed GET URLs for each file
        const files = await Promise.all(
            session.files.map(async (fileEntry) => {
                const downloadUrl = await generatePresignedGetUrl(
                    fileEntry.s3Key,
                    fileEntry.name,
                    urlTtlSeconds
                );
                return {
                    name: fileEntry.name,
                    relativePath: fileEntry.relativePath,
                    size: fileEntry.size,
                    type: fileEntry.type,
                    downloadUrl,
                };
            })
        );

        res.json({
            sessionId: session.uuid,
            files,
            totalSize: session.totalSize,
            fileCount: session.files.length,
            createdAt: session.createdAt.toISOString(),
            expiresAt: new Date(session.expiresAt).toISOString(),
            remainingSeconds,
            ...(session.burnToken && { burnToken: session.burnToken }),
        });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/share/:uuid/download
 * Download the entire share as a single ZIP file (preserves folder hierarchy).
 */
router.get('/:uuid/download', async (req, res, next) => {
    try {
        const { uuid } = req.params;
        const session = getSession(uuid);

        if (!session) {
            return res.status(404).json({
                error: 'Not found',
                message: 'This share link has expired or does not exist.',
            });
        }

        if (session.burnAfterReading) {
            if (session.isBurning) {
                if (session.zipDownloaded || !tokensMatch(req.query.token, session.burnToken)) {
                    return res.status(410).json({
                        error: 'Gone',
                        message: 'This secure link has already been consumed and self-destructed.',
                    });
                }
                session.zipDownloaded = true;
            } else {
                initiateBurn(session, uuid);
                session.zipDownloaded = true;
            }
        }

        const archiveName = `VillenShare_${uuid.substring(0, 8)}.zip`;
        const archive = archiver('zip', {
            zlib: { level: 0 },
        });

        let aborted = false;
        const activeStreams = new Set();

        const abortTransfer = () => {
            if (aborted) return;
            aborted = true;
            archive.abort();
            for (const s of activeStreams) {
                if (typeof s.destroy === 'function') s.destroy();
            }
            activeStreams.clear();
        };

        res.on('close', () => {
            if (!res.writableEnded) {
                abortTransfer();
            }
        });

        archive.on('error', (err) => {
            console.error('[Archive Error]:', err);
            abortTransfer();
            if (!res.headersSent) {
                res.status(500).json({ error: 'Internal Server Error', message: 'Failed to create archive.' });
            }
        });

        // Pre-fetch S3 streams before sending attachment headers so total failure does not send a broken 200 ZIP
        const preparedStreams = [];
        for (const file of session.files) {
            if (aborted) break;
            try {
                const safeEntryPath = sanitizeRelativePath(file.relativePath, file.name);
                const stream = await getFileStream(file.s3Key);
                activeStreams.add(stream);
                preparedStreams.push({ stream, name: safeEntryPath });
            } catch (fileErr) {
                console.error(`Failed to fetch file ${file.relativePath}:`, fileErr);
            }
        }

        if (aborted) return;

        if (preparedStreams.length === 0) {
            return res.status(502).json({
                error: 'Bad Gateway',
                message: 'Files could not be retrieved from storage. Upload may still be in progress or expired.',
            });
        }

        res.attachment(archiveName);
        res.setHeader('Content-Type', 'application/zip');
        archive.pipe(res);

        for (const { stream, name } of preparedStreams) {
            archive.append(stream, { name });
        }

        await archive.finalize();
    } catch (error) {
        next(error);
    }
});

export default router;
