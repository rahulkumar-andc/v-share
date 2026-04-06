export default function UploadProgress({ progress, fileCount, onCancel }) {
    return (
        <div className="space-y-4 animate-slide-up">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-surface-600/30 animate-pulse">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-surface-100">
                            Uploading {fileCount} file{fileCount !== 1 ? 's' : ''}...
                        </p>
                        <p className="text-xs text-surface-400">Direct to S3 via pre-signed URL</p>
                    </div>
                </div>
                <span className="text-2xl font-bold gradient-text font-mono">{progress}%</span>
            </div>

            <div className="progress-bar-bg h-3">
                <div
                    className="progress-bar-fill h-3"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <button
                onClick={onCancel}
                className="w-full py-2 rounded-xl text-sm font-medium text-surface-400 hover:text-red-400 hover:bg-red-500/10 border border-surface-700/30 hover:border-red-500/30 transition-all duration-200"
            >
                Cancel Upload
            </button>
        </div>
    );
}
