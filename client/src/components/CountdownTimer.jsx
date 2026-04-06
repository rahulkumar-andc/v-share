import { useState, useEffect } from 'react';

export default function CountdownTimer({ expiresAt, onExpired, compact = false }) {
    const [remaining, setRemaining] = useState(0);

    useEffect(() => {
        const updateRemaining = () => {
            const ms = new Date(expiresAt).getTime() - Date.now();
            const seconds = Math.max(0, Math.floor(ms / 1000));
            setRemaining(seconds);

            if (seconds <= 0 && onExpired) {
                onExpired();
            }
        };

        updateRemaining();
        const interval = setInterval(updateRemaining, 1000);
        return () => clearInterval(interval);
    }, [expiresAt, onExpired]);

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    const isUrgent = remaining < 300; // Less than 5 min
    const isCritical = remaining < 60; // Less than 1 min

    if (compact) {
        return (
            <span className={`font-mono text-sm font-semibold ${isCritical ? 'text-red-400 animate-pulse' :
                    isUrgent ? 'text-yellow-400' :
                        'text-accent-400'
                }`}>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
        );
    }

    return (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-mono font-semibold border ${isCritical
                ? 'text-red-400 bg-red-500/10 border-red-500/20 animate-pulse'
                : isUrgent
                    ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20'
                    : 'text-accent-400 bg-accent-500/10 border-accent-500/20'
            }`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </div>
    );
}
