import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const deletedBatches = [];
let mockS3Server;

await new Promise((resolve) => {
    mockS3Server = http.createServer((req, res) => {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
            if (req.method === 'GET') {
                res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
                res.end('mock-file-payload');
                return;
            }
            deletedBatches.push(Buffer.concat(chunks).toString('utf8'));
            res.writeHead(200, { 'Content-Type': 'application/xml' });
            res.end('<DeleteResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"></DeleteResult>');
        });
    });
    mockS3Server.listen(0, '127.0.0.1', resolve);
});

process.env.NODE_ENV = 'production';
process.env.AWS_REGION = 'ap-south-1';
process.env.AWS_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';
process.env.AWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
process.env.S3_BUCKET_NAME = 'test-bucket';
process.env.S3_ENDPOINT = `http://127.0.0.1:${mockS3Server.address().port}`;
process.env.ALLOWED_ORIGINS = 'https://villen.me';
process.env.MAX_FILES_PER_SESSION = '5';

const { default: app } = await import('../src/app.js');
const { generatePresignedPutUrl, generatePresignedGetUrl } = await import('../src/services/s3.service.js');
const { createSession, getSession, deleteSession, cleanupExpiredSessions } = await import('../src/services/session.service.js');
const { isValidUuid, sanitizeFileName, sanitizeRelativePath, sanitizeContentType } = await import('../src/utils/validation.js');

let server;
let baseUrl;

before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            baseUrl = `http://127.0.0.1:${addr.port}`;
            resolve();
        });
    });
});

after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    if (mockS3Server) {
        await new Promise((resolve) => mockS3Server.close(resolve));
    }
});

test('path & input sanitizers reject traversal, control bytes, and invalid types', () => {
    assert.equal(sanitizeFileName('report.pdf'), 'report.pdf');
    assert.throws(() => sanitizeFileName('../evil.sh'));
    assert.throws(() => sanitizeFileName('a/b.txt'));
    assert.throws(() => sanitizeFileName(123));

    assert.equal(sanitizeRelativePath('folder/sub/file.txt', 'file.txt'), 'folder/sub/file.txt');
    assert.equal(sanitizeRelativePath('/leading/slash.txt', 'slash.txt'), 'leading/slash.txt');
    assert.throws(() => sanitizeRelativePath('../../etc/passwd', 'passwd'));
    assert.throws(() => sanitizeRelativePath('folder\\..\\..\\evil.txt', 'evil.txt'));
    assert.throws(() => sanitizeRelativePath('a/\x00b.txt', 'b.txt'));

    assert.equal(sanitizeContentType('application/json; charset=utf-8'), 'application/json');
    assert.equal(sanitizeContentType('bad\r\nheader'), 'application/octet-stream');

    assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
    assert.equal(isValidUuid('not-a-uuid'), false);
});

test('generatePresignedPutUrl binds exact ContentLength and Content-Disposition escapes safely', async () => {
    const putUrl = await generatePresignedPutUrl('shares/id/test.txt', 'text/plain', 4096, 60);
    const parsed = new URL(putUrl);
    const signedHeaders = parsed.searchParams.get('X-Amz-SignedHeaders') || '';
    assert.match(signedHeaders, /content-length/);

    await assert.rejects(() => generatePresignedPutUrl('shares/id/test.txt', 'text/plain', 0));
    await assert.rejects(() => generatePresignedPutUrl('shares/id/test.txt', 'text/plain', -5));

    const getUrl = await generatePresignedGetUrl('shares/id/test.txt', 'bad"\r\nname.txt', 60);
    const getParsed = new URL(getUrl);
    const disp = getParsed.searchParams.get('response-content-disposition') || '';
    assert.doesNotMatch(disp, /[\r\n]/);
});

test('POST /api/upload/init enforces validation, traversal protection, and file caps', async () => {
    const postInit = (body, ip = '198.51.100.1') =>
        fetch(`${baseUrl}/api/upload/init`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Forwarded-For': ip,
            },
            body: JSON.stringify(body),
        });

    // Non-object file entry (null) returns 400 instead of 500
    let res = await postInit({ files: [null] });
    assert.equal(res.status, 400);

    // Non-object top-level array returns 400
    res = await postInit([]);
    assert.equal(res.status, 400);

    // Path traversal blocked
    res = await postInit({
        files: [{ name: 'ok.txt', size: 100, type: 'text/plain', relativePath: '../../evil.txt' }],
    });
    assert.equal(res.status, 400);

    // Non-integer size blocked
    res = await postInit({
        files: [{ name: 'ok.txt', size: 10.5, type: 'text/plain', relativePath: 'ok.txt' }],
    });
    assert.equal(res.status, 400);

    // Non-boolean burnAfterReading blocked
    res = await postInit({
        files: [{ name: 'ok.txt', size: 100, type: 'text/plain', relativePath: 'ok.txt' }],
        burnAfterReading: 'false',
    });
    assert.equal(res.status, 400);

    // Exceeding maxFilesPerSession (5 in test) blocked
    res = await postInit({
        files: Array.from({ length: 6 }, (_, i) => ({
            name: `f${i}.txt`,
            size: 10,
            type: 'text/plain',
            relativePath: `f${i}.txt`,
        })),
    });
    assert.equal(res.status, 400);

    // Duplicate relativePath blocked
    res = await postInit({
        files: [
            { name: 'a.txt', size: 10, type: 'text/plain', relativePath: 'dir/a.txt' },
            { name: 'a.txt', size: 10, type: 'text/plain', relativePath: 'dir/a.txt' },
        ],
    });
    assert.equal(res.status, 400);
});

test('burn-after-reading enforces single access and blocks unauthorized /download bypass', async () => {
    const initRes = await fetch(`${baseUrl}/api/upload/init`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '198.51.100.2',
        },
        body: JSON.stringify({
            files: [{ name: 'secret.txt', size: 42, type: 'text/plain', relativePath: 'secret.txt' }],
            burnAfterReading: true,
        }),
    });
    assert.equal(initRes.status, 201);
    const { sessionId, presignedUrls } = await initRes.json();
    assert.match(new URL(presignedUrls[0].uploadUrl).searchParams.get('X-Amz-SignedHeaders'), /content-length/);

    // Invalid UUID rejected fast with 400
    const badUuidRes = await fetch(`${baseUrl}/api/share/not-a-valid-uuid`, {
        headers: { 'X-Forwarded-For': '198.51.100.2' },
    });
    assert.equal(badUuidRes.status, 400);

    // First metadata read succeeds and issues burnToken
    const firstGet = await fetch(`${baseUrl}/api/share/${sessionId}`, {
        headers: { 'X-Forwarded-For': '198.51.100.3' },
    });
    assert.equal(firstGet.status, 200);
    const shareBody = await firstGet.json();
    assert.ok(shareBody.burnToken);

    // Second metadata read returns 410 Gone
    const secondGet = await fetch(`${baseUrl}/api/share/${sessionId}`, {
        headers: { 'X-Forwarded-For': '198.51.100.4' },
    });
    assert.equal(secondGet.status, 410);

    // Direct /download without token or with wrong token returns 410 Gone
    const noTokenDl = await fetch(`${baseUrl}/api/share/${sessionId}/download`, {
        headers: { 'X-Forwarded-For': '198.51.100.4' },
    });
    assert.equal(noTokenDl.status, 410);

    const wrongTokenDl = await fetch(`${baseUrl}/api/share/${sessionId}/download?token=deadbeef`, {
        headers: { 'X-Forwarded-For': '198.51.100.4' },
    });
    assert.equal(wrongTokenDl.status, 410);

    // Single valid burnToken /download succeeds, second attempt returns 410 Gone
    const validDl = await fetch(`${baseUrl}/api/share/${sessionId}/download?token=${shareBody.burnToken}`, {
        headers: { 'X-Forwarded-For': '198.51.100.4' },
    });
    assert.equal(validDl.status, 200);
    assert.match(validDl.headers.get('content-type') || '', /application\/zip/);
    await validDl.arrayBuffer();

    const replayDl = await fetch(`${baseUrl}/api/share/${sessionId}/download?token=${shareBody.burnToken}`, {
        headers: { 'X-Forwarded-For': '198.51.100.4' },
    });
    assert.equal(replayDl.status, 410);

    deleteSession(sessionId);
});

test('CORS rejects untrusted production origins and trust proxy separates client IPs', async () => {
    const evilCors = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example', 'X-Forwarded-For': '198.51.100.10' },
    });
    assert.equal(evilCors.headers.get('access-control-allow-origin'), null);

    const goodCors = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://villen.me', 'X-Forwarded-For': '198.51.100.11' },
    });
    assert.equal(goodCors.headers.get('access-control-allow-origin'), 'https://villen.me');

    // Rate limit per-IP: exhaust IP A (10 req/min), verify IP B still allowed
    const payload = JSON.stringify({
        files: [{ name: 'a.txt', size: 10, type: 'text/plain', relativePath: 'a.txt' }],
    });
    const createdIds = [];
    for (let i = 0; i < 10; i++) {
        const r = await fetch(`${baseUrl}/api/upload/init`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.10' },
            body: payload,
        });
        assert.equal(r.status, 201);
        createdIds.push((await r.json()).sessionId);
    }
    const blocked = await fetch(`${baseUrl}/api/upload/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.10' },
        body: payload,
    });
    assert.equal(blocked.status, 429);

    const otherIp = await fetch(`${baseUrl}/api/upload/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.11' },
        body: payload,
    });
    assert.equal(otherIp.status, 201);
    createdIds.push((await otherIp.json()).sessionId);

    for (const id of createdIds) deleteSession(id);
});

test('cleanupExpiredSessions removes expired session entries and deletes S3 objects', async () => {
    const beforeCount = deletedBatches.length;
    const { session } = createSession([{ name: 'exp.txt', size: 12, type: 'text/plain', relativePath: 'exp.txt' }]);
    session.expiresAt = Date.now() - 1000;
    assert.equal(getSession(session.uuid), null);

    const { session: s2 } = createSession([{ name: 'exp2.txt', size: 12, type: 'text/plain', relativePath: 'exp2.txt' }]);
    s2.expiresAt = Date.now() - 1000;
    await cleanupExpiredSessions();
    assert.equal(getSession(s2.uuid), null);
    assert.ok(deletedBatches.length > beforeCount);
    assert.match(deletedBatches.at(-1), new RegExp(s2.uuid));
});
