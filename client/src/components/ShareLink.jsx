import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import CountdownTimer from './CountdownTimer.jsx';

export default function ShareLink({ url, expiresAt, onReset }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = url;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    return (
        <div className="space-y-6 animate-slide-up">
            {/* Success Header */}
            <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center bg-accent-500/10 border border-accent-500/20 animate-pulse-glow">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                </div>
                <h3 className="text-xl font-bold text-white mb-1">Upload Complete!</h3>
                <p className="text-sm text-surface-300">Your files are ready to share</p>
            </div>

            {/* QR Code */}
            <div className="flex justify-center mb-6">
                <div className="p-4 bg-white rounded-xl shadow-lg ring-4 ring-white/10">
                    <QRCodeSVG
                        value={url}
                        size={160}
                        bgColor={"#ffffff"}
                        fgColor={"#000000"}
                        level={"Q"}
                        includeMargin={false}
                    />
                </div>
            </div>

            {/* Share URL */}
            <div className="glass-card p-4 space-y-3">
                <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                        <p className="text-xs text-surface-400 mb-1">Share Link</p>
                        <p className="text-sm font-mono text-accent-300 truncate">{url}</p>
                    </div>
                    <button
                        onClick={handleCopy}
                        className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${copied
                            ? 'bg-accent-500/20 text-accent-300 border border-accent-500/30'
                            : 'bg-surface-800/50 text-surface-200 border border-surface-600/30 hover:bg-surface-700/50 hover:border-surface-500/50'
                            }`}
                    >
                        {copied ? (
                            <span className="flex items-center gap-1.5">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                </svg>
                                Copied!
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9.75a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                                </svg>
                                Copy
                            </span>
                        )}
                    </button>
                </div>

                {/* Expiry Info */}
                <div className="flex items-center justify-between pt-2 border-t border-surface-700/30">
                    <span className="text-xs text-surface-400">This link will expire in:</span>
                    <CountdownTimer expiresAt={expiresAt} compact />
                </div>
            </div>

            {/* Upload More */}
            <button
                onClick={onReset}
                className="w-full py-3 rounded-xl text-sm font-medium text-surface-300 hover:text-white bg-surface-900/30 border border-surface-700/30 hover:border-surface-600/50 transition-all duration-200 flex items-center justify-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Upload More Files
            </button>
        </div>
    );
}
