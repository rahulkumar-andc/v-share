export default function FileList({ files, totalSize, uploadProgress, onRemove, disabled }) {
    const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    const maxSize = 20 * 1024 * 1024;
    const sizePercent = Math.min((totalSize / maxSize) * 100, 100);
    const isOverLimit = totalSize > maxSize;

    return (
        <div className="space-y-4 animate-slide-up">
            {/* Size bar */}
            <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-surface-300">
                        {files.length} file{files.length !== 1 ? 's' : ''} selected
                    </span>
                    <span className={`font-mono font-medium ${isOverLimit ? 'text-red-400' : 'text-surface-200'}`}>
                        {formatSize(totalSize)} / {formatSize(maxSize)}
                    </span>
                </div>
                <div className="progress-bar-bg">
                    <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                            width: `${sizePercent}%`,
                            background: isOverLimit
                                ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                                : 'linear-gradient(90deg, #5c6bf2, #08d699)',
                        }}
                    />
                </div>
            </div>

            {/* File list */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {files.map(({ file, relativePath }, index) => {
                    const progress = uploadProgress?.[relativePath];
                    return (
                        <div key={`${relativePath}-${index}`} className="file-item">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-surface-800/50">
                                    {getFileIcon(file.name)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-surface-100 truncate">{relativePath}</p>
                                    <p className="text-xs text-surface-400">{formatSize(file.size)}</p>
                                    {progress !== undefined && progress < 100 && (
                                        <div className="progress-bar-bg mt-1 h-1">
                                            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 ml-2">
                                {progress === 100 && (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-accent-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                    </svg>
                                )}
                                {!disabled && progress === undefined && (
                                    <button
                                        onClick={() => onRemove(index)}
                                        className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function getFileIcon(filename) {
    const ext = filename.split('.').pop()?.toLowerCase();
    const iconClass = 'w-4 h-4';

    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'];
    const videoExts = ['mp4', 'avi', 'mov', 'mkv', 'webm'];
    const docExts = ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf'];
    const codeExts = ['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'html', 'css', 'json', 'xml'];
    const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];

    if (imageExts.includes(ext)) {
        return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-pink-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3 3h18v18H3V3Z" /></svg>;
    }
    if (videoExts.includes(ext)) {
        return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-purple-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>;
    }
    if (docExts.includes(ext)) {
        return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-blue-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>;
    }
    if (codeExts.includes(ext)) {
        return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-green-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" /></svg>;
    }
    if (archiveExts.includes(ext)) {
        return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-yellow-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>;
    }

    return <svg xmlns="http://www.w3.org/2000/svg" className={`${iconClass} text-surface-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>;
}
