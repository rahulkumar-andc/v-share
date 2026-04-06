import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getShare } from '../services/api.js';
import FileTree from '../components/FileTree.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';

export default function SharePage() {
    const { uuid } = useParams();
    const [shareData, setShareData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [expired, setExpired] = useState(false);

    const fetchShare = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getShare(uuid);
            setShareData(data);
            setError(null);

            if (data.remainingSeconds <= 0) {
                setExpired(true);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [uuid]);

    useEffect(() => {
        fetchShare();
    }, [fetchShare]);

    const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center animate-fade-in">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-full border-4 border-surface-700 border-t-accent-500 animate-spin" />
                    <p className="text-surface-300 text-lg">Loading share...</p>
                </div>
            </div>
        );
    }

    // Error / Expired state
    if (error || expired) {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center glass-card p-10 max-w-md animate-fade-in">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center bg-red-500/10 border border-red-500/20">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold mb-3 text-white">
                        {expired ? 'Link Expired' : 'Link Not Found'}
                    </h2>
                    <p className="text-surface-300 mb-8">
                        {expired
                            ? 'This share link has expired. Files are automatically removed after 30 minutes.'
                            : error || 'This share link does not exist or has already expired.'}
                    </p>
                    <Link to="/" className="btn-primary inline-flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                        </svg>
                        Upload New Files
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="py-6 px-6">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-3 group">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110" style={{ background: 'linear-gradient(135deg, #5c6bf2, #08d699)' }}>
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                            </svg>
                        </div>
                        <h1 className="text-xl font-bold">
                            <span className="gradient-text">VillenShare</span>
                        </h1>
                    </Link>
                    <CountdownTimer
                        expiresAt={shareData.expiresAt}
                        onExpired={() => setExpired(true)}
                    />
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex items-start justify-center px-4 py-8">
                <div className="w-full max-w-2xl animate-fade-in">
                    {/* Info Bar */}
                    <div className="glass-card p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold text-white mb-1">Shared Files</h2>
                            <p className="text-sm text-surface-300">
                                {shareData.fileCount} file{shareData.fileCount !== 1 ? 's' : ''} • {formatSize(shareData.totalSize)}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-mono text-surface-400 bg-surface-950/50 px-3 py-1.5 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
                            </svg>
                            {uuid.slice(0, 8)}...
                        </div>
                    </div>

                    {/* Download All CTA */}
                    {shareData.fileCount > 1 && (
                        <div className="mb-6 flex justify-end">
                            <a
                                href={
                                    shareData.burnToken
                                        ? `/api/share/${uuid}/download?token=${encodeURIComponent(shareData.burnToken)}`
                                        : `/api/share/${uuid}/download`
                                }
                                className="btn-accent py-2.5 px-5 text-sm inline-flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                </svg>
                                Download Folder (ZIP)
                            </a>
                        </div>
                    )}

                    {/* File Tree */}
                    <div className="glass-card p-6">
                        <FileTree files={shareData.files} />
                    </div>

                    {/* Upload More CTA */}
                    <div className="text-center mt-8">
                        <Link
                            to="/"
                            className="text-sm text-surface-400 hover:text-accent-400 transition-colors inline-flex items-center gap-1.5"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                            Upload more files
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
