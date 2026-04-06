import { useState, useCallback, useRef } from 'react';
import DropZone from '../components/DropZone.jsx';
import FileList from '../components/FileList.jsx';
import UploadProgress from '../components/UploadProgress.jsx';
import ShareLink from '../components/ShareLink.jsx';
import { initUpload, uploadFileToS3 } from '../services/api.js';

const MAX_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

export default function UploadPage() {
    const [files, setFiles] = useState([]);
    const [totalSize, setTotalSize] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState({});
    const [overallProgress, setOverallProgress] = useState(0);
    const [shareUrl, setShareUrl] = useState(null);
    const [expiresAt, setExpiresAt] = useState(null);
    const [error, setError] = useState(null);
    const [uploadComplete, setUploadComplete] = useState(false);
    const [burnAfterReading, setBurnAfterReading] = useState(false); // Added state
    const abortRef = useRef(null);

    const processFiles = useCallback((fileList) => {
        const newFiles = [];
        let size = 0;

        for (const file of fileList) {
            const relativePath = file.webkitRelativePath || file.name;
            newFiles.push({ file, relativePath });
            size += file.size;
        }

        if (size > MAX_SIZE_BYTES) {
            setError(`Total size (${(size / 1024 / 1024).toFixed(2)}MB) exceeds the 20MB limit.`);
            return;
        }

        setFiles(newFiles);
        setTotalSize(size);
        setError(null);
        setShareUrl(null);
        setUploadComplete(false);
        setUploadProgress({});
        setOverallProgress(0);
    }, []);

    const handleUpload = async () => {
        if (files.length === 0) return;
        setUploading(true);
        setError(null);
        setUploadProgress({});
        setOverallProgress(0);

        const abortController = new AbortController();
        abortRef.current = abortController;

        try {
            // Step 1: Initialize upload session
            const fileMetadata = files.map(({ file, relativePath }) => ({
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
                relativePath,
            }));

            const { sessionId, shareUrl: sUrl, expiresAt: exp, presignedUrls } = await initUpload(fileMetadata, burnAfterReading); // Updated initUpload call

            // Step 2: Upload each file to S3 via pre-signed URLs
            let completedFiles = 0;
            const fileProgresses = {};

            for (let i = 0; i < presignedUrls.length; i++) {
                if (abortController.signal.aborted) break;

                const { uploadUrl, relativePath } = presignedUrls[i];
                const { file } = files[i];

                fileProgresses[relativePath] = 0;

                try {
                    await uploadFileToS3(
                        uploadUrl,
                        file,
                        (percent) => {
                            fileProgresses[relativePath] = percent;
                            setUploadProgress({ ...fileProgresses });

                            // Calculate overall progress
                            const totalPercent = Object.values(fileProgresses).reduce((a, b) => a + b, 0);
                            setOverallProgress(Math.round(totalPercent / presignedUrls.length));
                        },
                        abortController.signal
                    );

                    completedFiles++;
                    fileProgresses[relativePath] = 100;
                    setUploadProgress({ ...fileProgresses });
                } catch (fileError) {
                    if (fileError.name === 'AbortError') throw fileError;

                    // Retry once on failure
                    console.warn(`Retrying upload for ${relativePath}...`, fileError);
                    fileProgresses[relativePath] = 0;
                    setUploadProgress({ ...fileProgresses });

                    await uploadFileToS3(
                        uploadUrl,
                        file,
                        (percent) => {
                            fileProgresses[relativePath] = percent;
                            setUploadProgress({ ...fileProgresses });
                            const totalPercent = Object.values(fileProgresses).reduce((a, b) => a + b, 0);
                            setOverallProgress(Math.round(totalPercent / presignedUrls.length));
                        },
                        abortController.signal
                    );

                    completedFiles++;
                    fileProgresses[relativePath] = 100;
                    setUploadProgress({ ...fileProgresses });
                }
            }

            // Step 3: All done
            setOverallProgress(100);
            setShareUrl(`${window.location.origin}/share/${sessionId}`);
            setExpiresAt(exp);
            setUploadComplete(true);
        } catch (err) {
            if (err.name === 'AbortError') {
                setError('Upload cancelled.');
            } else {
                setError(err.message || 'An error occurred during upload.');
            }
        } finally {
            setUploading(false);
            abortRef.current = null;
        }
    };

    const handleCancel = () => {
        if (abortRef.current) {
            abortRef.current.abort();
        }
    };

    const handleReset = () => {
        setFiles([]);
        setTotalSize(0);
        setUploadProgress({});
        setOverallProgress(0);
        setShareUrl(null);
        setExpiresAt(null);
        setError(null);
        setUploadComplete(false);
        setBurnAfterReading(false); // Reset burn after reading state
    };

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="py-6 px-6">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #5c6bf2, #08d699)' }}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                            </svg>
                        </div>
                        <h1 className="text-xl font-bold">
                            <span className="gradient-text">VillenShare</span>
                        </h1>
                    </div>
                    <span className="text-xs text-surface-400 font-mono hidden sm:block">Anonymous • Ephemeral • Secure</span>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex items-center justify-center px-4 py-8">
                <div className="w-full max-w-2xl animate-fade-in">
                    {/* Hero */}
                    <div className="text-center mb-10">
                        <h2 className="text-4xl sm:text-5xl font-extrabold mb-4 leading-tight">
                            Share files <span className="gradient-text">anonymously</span>
                        </h2>
                        <p className="text-surface-300 text-lg max-w-md mx-auto">
                            Upload files or entire folders. Get a link that self-destructs in 30 minutes. No accounts. No tracking.
                        </p>
                    </div>

                    {/* Upload Card */}
                    <div className="glass-card p-6 sm:p-8 space-y-6">
                        {/* Drop Zone */}
                        {!uploadComplete && (
                            <DropZone
                                onFilesSelected={processFiles}
                                disabled={uploading}
                            />
                        )}

                        {/* Burn after reading checkbox */}
                        {!uploadComplete && files.length > 0 && (
                            <div className="flex items-center justify-end">
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <div className="relative flex items-center">
                                        <input
                                            type="checkbox"
                                            className="peer sr-only"
                                            checked={burnAfterReading}
                                            onChange={(e) => setBurnAfterReading(e.target.checked)}
                                            disabled={uploading}
                                        />
                                        <div className="w-10 h-6 bg-surface-800 rounded-full peer-checked:bg-accent-500/80 peer-focus:ring-2 peer-focus:ring-accent-500/50 transition-colors duration-200"></div>
                                        <div className="absolute left-1 top-1 w-4 h-4 bg-surface-400 rounded-full peer-checked:bg-white peer-checked:translate-x-4 transition-transform duration-200"></div>
                                    </div>
                                    <span className="text-sm text-surface-300 group-hover:text-surface-100 transition-colors">
                                        🔥 Burn after reading (Self-destruct)
                                    </span>
                                </label>
                            </div>
                        )}

                        {/* Error Message */}
                        {error && (
                            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 animate-slide-up">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                                </svg>
                                <span className="text-sm">{error}</span>
                            </div>
                        )}

                        {/* File List */}
                        {files.length > 0 && !uploadComplete && (
                            <FileList
                                files={files}
                                totalSize={totalSize}
                                uploadProgress={uploadProgress}
                                onRemove={(index) => {
                                    const updated = files.filter((_, i) => i !== index);
                                    setFiles(updated);
                                    setTotalSize(updated.reduce((sum, f) => sum + f.file.size, 0));
                                }}
                                disabled={uploading}
                            />
                        )}

                        {/* Upload Progress */}
                        {uploading && (
                            <UploadProgress
                                progress={overallProgress}
                                fileCount={files.length}
                                onCancel={handleCancel}
                            />
                        )}

                        {/* Upload Button */}
                        {files.length > 0 && !uploading && !uploadComplete && (
                            <button
                                onClick={handleUpload}
                                className="btn-accent w-full text-lg"
                                disabled={files.length === 0}
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                                    </svg>
                                    Upload & Generate Link
                                </span>
                            </button>
                        )}

                        {/* Share Link */}
                        {uploadComplete && shareUrl && (
                            <ShareLink
                                url={shareUrl}
                                expiresAt={expiresAt}
                                onReset={handleReset}
                            />
                        )}
                    </div>

                    {/* Info Footer */}
                    <div className="flex flex-wrap justify-center gap-6 mt-8 text-xs text-surface-400">
                        <div className="flex items-center gap-1.5">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                            </svg>
                            No authentication
                        </div>
                        <div className="flex items-center gap-1.5">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                            30-min auto-expiry
                        </div>
                        <div className="flex items-center gap-1.5">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                            </svg>
                            20MB max per transfer
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
