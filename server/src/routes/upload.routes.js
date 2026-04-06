import { Router } from 'express';
import { createSession } from '../services/session.service.js';
import { generatePresignedPutUrl } from '../services/s3.service.js';

const router = Router();

/**
 * POST /api/upload/init
 * Initialize an upload session and return pre-signed PUT URLs.
 *
 * Body: { files: [{ name, size, type, relativePath }] }
 * Response: { sessionId, shareUrl, expiresAt, presignedUrls: [{ name, relativePath, uploadUrl }] }
 */
router.post('/init', async (req, res, next) => {
    try {
        const { files } = req.body;

        if (!files || !Array.isArray(files) || files.length === 0) {
            return res.status(400).json({ error: 'Bad Request', message: 'No files provided in metadata payload.' });
        }

        const { burnAfterReading = false } = req.body;

        // Validate each file entry
        for (const file of files) {
            if (!file.name || typeof file.name !== 'string' || !Number.isInteger(file.size) || file.size <= 0) {
                return res.status(400).json({
                    error: 'Invalid file entry',
                    message: `File "${typeof file?.name === 'string' ? file.name : 'unknown'}" has invalid properties. Each file needs name and positive integer size.`,
                });
            }
        }

        // Create session (validates total size internally)
        const { session } = createSession(files, burnAfterReading);

        // Generate pre-signed PUT URLs for each file (bound to exact ContentLength)
        const presignedUrls = await Promise.all(
            session.files.map(async (fileEntry) => {
                const uploadUrl = await generatePresignedPutUrl(fileEntry.s3Key, fileEntry.type, fileEntry.size);
                return {
                    name: fileEntry.name,
                    relativePath: fileEntry.relativePath,
                    s3Key: fileEntry.s3Key,
                    uploadUrl,
                };
            })
        );

        res.status(201).json({
            sessionId: session.uuid,
            shareUrl: `/share/${session.uuid}`,
            expiresAt: new Date(session.expiresAt).toISOString(),
            totalSize: session.totalSize,
            fileCount: session.fileCount,
            presignedUrls,
        });
    } catch (error) {
        next(error);
    }
});

export default router;
