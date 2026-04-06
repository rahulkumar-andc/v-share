import { Router } from 'express';
import archiver from 'archiver';
import { getSession, deleteSession } from '../services/session.service.js';
import { generatePresignedGetUrl, getFileStream, deleteFilesFromS3 } from '../services/s3.service.js';
import { isValidUuid, sanitizeRelativePath } from '../utils/validation.js';

const router = Router();

router.param('uuid', (req, res, next, uuid) => {
    if (!isValidUuid(uuid)) {
        return res.status(400).json({ error: 'Bad Request', message: 'Invalid share ID format.' });
    }
    next();
});

/**
 * GET /api/share/:uuid
 * Retrieve share metadata and pre-signed download URLs.
 *
 * Response: { sessionId, files, totalSize, createdAt, expiresAt, remainingSeconds }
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

            // Mark as burning and start 5-minute countdown for ZIP/File downloads to finish
            session.isBurning = true;
            console.log(`[BURN] Session ${uuid} opened. Initiating 5-minute self-destruct sequence...`);

            setTimeout(async () => {
                console.log(`[BURN] Executing hard delete for session ${uuid}`);
                deleteSession(uuid);
                const keys = session.files.map(f => f.s3Key);
                await deleteFilesFromS3(keys);
            }, 5 * 60 * 1000); // 5 minutes is generous enough for a 20MB download
        }

        // Generate pre-signed GET URLs for each file
        const files = await Promise.all(
            session.files.map(async (fileEntry) => {
                const downloadUrl = await generatePresignedGetUrl(
                    fileEntry.s3Key,
                    fileEntry.name,
                    remainingSeconds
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

        // If it's a burn-after-reading link being downloaded directly without viewing the page first
        if (session.burnAfterReading && !session.isBurning) {
            session.isBurning = true;
            console.log(`[BURN] Session ${uuid} ZIP downloaded directly. Initiating 5-minute self-destruct sequence...`);
            setTimeout(async () => {
                deleteSession(uuid);
                const keys = session.files.map(f => f.s3Key);
                await deleteFilesFromS3(keys);
            }, 5 * 60 * 1000);
        }

        const archiveName = `VillenShare_${uuid.substring(0, 8)}.zip`;
        res.attachment(archiveName);
        res.setHeader('Content-Type', 'application/zip');

        // Level 0: Store only, no compression (faster, prevents damage to files)
        const archive = archiver('zip', {
            zlib: { level: 0 },
        });

        archive.on('error', (err) => {
            console.error('[Archive Error]:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Internal Server Error', message: 'Failed to create archive.' });
            }
        });

        // Pipe the archive output to the response directly
        archive.pipe(res);

        // Stream each file from S3 into the archive using sanitized paths
        for (const file of session.files) {
            try {
                const safeEntryPath = sanitizeRelativePath(file.relativePath, file.name);
                const stream = await getFileStream(file.s3Key);
                archive.append(stream, { name: safeEntryPath });
            } catch (fileErr) {
                console.error(`Failed to stream file ${file.relativePath}:`, fileErr);
                // Continue zipping the rest even if one file fails
            }
        }

        await archive.finalize();
    } catch (error) {
        next(error);
    }
});

export default router;
