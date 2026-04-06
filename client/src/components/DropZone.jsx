import { useState, useRef, useCallback } from 'react';

export default function DropZone({ onFilesSelected, disabled }) {
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        if (!disabled) setIsDragOver(true);
    }, [disabled]);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragOver(false);
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (disabled) return;

        const items = e.dataTransfer.items;
        if (items) {
            const filePromises = [];
            for (const item of items) {
                const entry = item.webkitGetAsEntry?.();
                if (entry) {
                    filePromises.push(readEntry(entry));
                }
            }
            Promise.all(filePromises).then((results) => {
                const allFiles = results.flat();
                if (allFiles.length > 0) onFilesSelected(allFiles);
            });
        } else if (e.dataTransfer.files.length > 0) {
            onFilesSelected(e.dataTransfer.files);
        }
    }, [disabled, onFilesSelected]);

    const readEntry = (entry, path = '') => {
        return new Promise((resolve) => {
            if (entry.isFile) {
                entry.file((file) => {
                    // Attach relative path for folder structure preservation
                    Object.defineProperty(file, 'webkitRelativePath', {
                        value: path ? `${path}/${file.name}` : file.name,
                        writable: false,
                    });
                    resolve([file]);
                });
            } else if (entry.isDirectory) {
                const dirReader = entry.createReader();
                const entries = [];
                const readEntries = () => {
                    dirReader.readEntries((results) => {
                        if (results.length === 0) {
                            Promise.all(
                                entries.map((e) => readEntry(e, path ? `${path}/${entry.name}` : entry.name))
                            ).then((results) => resolve(results.flat()));
                        } else {
                            entries.push(...results);
                            readEntries();
                        }
                    });
                };
                readEntries();
            }
        });
    };

    return (
        <div className="space-y-3">
            <div
                className={`dropzone ${isDragOver ? 'dropzone-active' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !disabled && fileInputRef.current?.click()}
            >
                <div className="animate-float mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-14 mx-auto text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
                    </svg>
                </div>
                <p className="text-lg font-semibold text-surface-200 mb-1">
                    {isDragOver ? 'Drop files here' : 'Drag & drop files or folders'}
                </p>
                <p className="text-sm text-surface-400">
                    or click to browse • Max 20MB total
                </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-surface-200 transition-all duration-200 hover:bg-surface-800/50 bg-surface-900/30 border border-surface-700/30 hover:border-surface-600/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                    Select Files
                </button>
                <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    disabled={disabled}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-surface-200 transition-all duration-200 hover:bg-surface-800/50 bg-surface-900/30 border border-surface-700/30 hover:border-surface-600/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
                    </svg>
                    Select Folder
                </button>
            </div>

            {/* Hidden Inputs */}
            <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => e.target.files.length && onFilesSelected(e.target.files)}
                disabled={disabled}
            />
            <input
                ref={folderInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => e.target.files.length && onFilesSelected(e.target.files)}
                disabled={disabled}
                {...{ webkitdirectory: '', directory: '' }}
            />
        </div>
    );
}
