export default function FileTree({ files }) {
    const formatSize = (bytes) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    // Build tree structure from flat file list
    const tree = buildTree(files);

    return (
        <div className="space-y-1">
            {tree.map((node, i) => (
                <TreeNode key={i} node={node} depth={0} formatSize={formatSize} />
            ))}
        </div>
    );
}

function buildTree(files) {
    const root = [];

    for (const file of files) {
        const parts = file.relativePath.split('/');
        let current = root;

        for (let i = 0; i < parts.length; i++) {
            const name = parts[i];
            const isLast = i === parts.length - 1;

            if (isLast) {
                current.push({
                    name,
                    type: 'file',
                    size: file.size,
                    fileType: file.type,
                    downloadUrl: file.downloadUrl,
                });
            } else {
                let folder = current.find((n) => n.type === 'folder' && n.name === name);
                if (!folder) {
                    folder = { name, type: 'folder', children: [] };
                    current.push(folder);
                }
                current = folder.children;
            }
        }
    }

    return root;
}

function TreeNode({ node, depth, formatSize }) {
    if (node.type === 'folder') {
        return (
            <div>
                <div
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-800/30 transition-colors"
                    style={{ paddingLeft: `${depth * 20 + 12}px` }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-accent-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
                    </svg>
                    <span className="text-sm font-medium text-surface-100">{node.name}</span>
                    <span className="text-xs text-surface-500">({node.children.length})</span>
                </div>
                {node.children.map((child, i) => (
                    <TreeNode key={i} node={child} depth={depth + 1} formatSize={formatSize} />
                ))}
            </div>
        );
    }

    return (
        <div
            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-surface-800/30 transition-colors group"
            style={{ paddingLeft: `${depth * 20 + 12}px` }}
        >
            <div className="flex items-center gap-2 min-w-0 flex-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-surface-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
                <span className="text-sm text-surface-200 truncate">{node.name}</span>
                <span className="text-xs text-surface-500 flex-shrink-0">{formatSize(node.size)}</span>
            </div>
            <a
                href={node.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-accent-400 bg-accent-500/10 border border-accent-500/20 hover:bg-accent-500/20 hover:border-accent-500/30 transition-all duration-200 opacity-0 group-hover:opacity-100"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                Download
            </a>
        </div>
    );
}
