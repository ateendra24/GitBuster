export type RepoTreeItem = {
    path: string;
    type: 'blob' | 'tree';
    size?: number;
};

export type ToneKind = 'blue' | 'green' | 'amber' | 'purple' | 'indigo';

export type ArchitectureNode = {
    id: string;
    title: string;
    path: string;
    fileLabel: string;
    type: 'blob' | 'tree';
    row: number;
};

export type ArchitectureGroup = {
    id: string;
    title: string;
    tone: ToneKind;
    nodes: ArchitectureNode[];
};

export type ArchitectureEdge = {
    from: string;
    to: string;
    label: string;
    style: 'solid' | 'dashed';
};

export type ArchitectureGraph = {
    actor: {
        id: string;
        label: string;
    };
    groups: ArchitectureGroup[];
    edges: ArchitectureEdge[];
    source: 'ai' | 'auto';
    cached?: boolean;
};

const IGNORED_SEGMENTS = new Set([
    '.git',
    'node_modules',
    '.next',
    '.nuxt',
    'dist',
    'build',
    'out',
    '__pycache__',
    '.pytest_cache',
    '.mypy_cache',
    '.venv',
    'venv',
    'env',
    'coverage',
    '.turbo',
    '.cache',
    'target',
    'vendor',
    '.idea',
    '.vscode',
    'bower_components',
    '.DS_Store',
]);

export function isIgnoredPath(path: string): boolean {
    return path.split('/').some((p) => IGNORED_SEGMENTS.has(p));
}

export function githubNodeUrl(
    owner: string,
    repo: string,
    branch: string,
    path: string,
    type: 'blob' | 'tree'
): string {
    const clean = (path || '').trim().replace(/^\/+|\/+$/g, '');
    if (!clean) {
        return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree/${encodeURIComponent(branch)}`;
    }
    const encoded = clean
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
    return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${type}/${encodeURIComponent(branch)}/${encoded}`;
}

function humanizeSegment(name: string): string {
    const withoutExt = name.replace(/\.[a-z0-9]+$/i, '');
    const spaced = withoutExt
        .replace(/^use([A-Z])/, 'Use $1')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[-_]+/g, ' ')
        .trim();
    if (!spaced) return name;
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function fileScore(path: string): number {
    const base = (path.split('/').pop() || '').toLowerCase();
    let s = 0;
    if (/^(page|layout|main|app|server|index)\.(tsx|jsx|ts|js|py|go|rs)$/.test(base)) s += 100;
    if (/(schema|model|route|api|logic|chat|auth|socket|ably|redis|store|client|service|config)/.test(base)) s += 45;
    if (/\.(tsx|jsx|ts|js|py|go|rs|prisma|sql)$/.test(base)) s += 15;
    s -= path.split('/').length * 2;
    return s;
}

/**
 * Smart multi-column fallback builder used only when the AI endpoint is
 * unavailable/rate-limited. Always builds a GitDiagram-style grouped horizontal
 * graph with node-to-node solid/dashed connections (never a single vertical line).
 */
export function buildFallbackArchitectureGraph(
    rawTree: RepoTreeItem[],
    owner: string,
    repo: string
): ArchitectureGraph {
    const files = rawTree
        .filter((item) => item.type === 'blob' && item.path && !isIgnoredPath(item.path))
        .map((item) => item.path);

    const uiFiles: string[] = [];
    const logicFiles: string[] = [];
    const apiFiles: string[] = [];
    const dataFiles: string[] = [];
    const configFiles: string[] = [];

    for (const f of files) {
        const lower = f.toLowerCase();
        const parts = lower.split('/');
        const base = parts[parts.length - 1] || '';

        if (/(schema|models?|migrations?|prisma|db|database|sql)/.test(lower)) {
            dataFiles.push(f);
        } else if (
            parts.some((p) => /^(api|routes?|routers?|controllers?|handlers?|endpoints?|server|backend|back)$/.test(p)) ||
            base === 'route.ts' ||
            base === 'route.js' ||
            base === 'main.py'
        ) {
            apiFiles.push(f);
        } else if (
            parts.some((p) => /^(hooks?|lib|services?|utils?|helpers?|core|store|context|shared)$/.test(p))
        ) {
            logicFiles.push(f);
        } else if (
            parts.some((p) => /^(components?|containers?|pages?|views?|app|ui|layouts?|front|frontend|client|web)$/.test(p)) ||
            /\.(tsx|jsx|vue|svelte|css|html)$/.test(base)
        ) {
            uiFiles.push(f);
        } else if (
            parts.length === 1 ||
            /(config|dockerfile|docker-compose|\.github|package\.json|pyproject|requirements|tsconfig|readme)/.test(lower)
        ) {
            configFiles.push(f);
        } else {
            logicFiles.push(f);
        }
    }

    const toNodes = (
        list: string[],
        prefix: string,
        maxCount: number,
        hasHub: boolean
    ): ArchitectureNode[] => {
        if (list.length === 0) return [];
        const sorted = [...list].sort((a, b) => fileScore(b) - fileScore(a));
        const nodes: ArchitectureNode[] = [];
        const seenLabels = new Set<string>();

        // Group API/route files by parent folder when there are multiple route files or overflow
        const hasDuplicateBasenames =
            new Set(sorted.map((f) => (f.split('/').pop() || '').toLowerCase())).size < sorted.length;
        const shouldGroupByParent = prefix === 'api' && (sorted.length > maxCount || hasDuplicateBasenames);
        if (shouldGroupByParent) {
            const byDir = new Map<string, string[]>();
            for (const f of sorted) {
                const segs = f.split('/');
                const dir = segs.length > 1 ? segs.slice(0, -1).join('/') : '';
                if (!byDir.has(dir)) byDir.set(dir, []);
                byDir.get(dir)!.push(f);
            }
            const topDirs = [...byDir.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, maxCount);
            topDirs.forEach(([dir, arr], i) => {
                const dirName = dir ? dir.split('/').pop() || dir : 'API';
                nodes.push({
                    id: `${prefix}_${i}`,
                    title: `${humanizeSegment(dirName)} API`,
                    path: dir || arr[0],
                    fileLabel: dir ? `${dirName}/` : arr[0].split('/').pop() || '',
                    type: dir ? 'tree' : 'blob',
                    row: 0,
                });
            });
            return nodes;
        }

        let idx = 0;
        for (const f of sorted) {
            if (nodes.length >= maxCount) break;
            const base = f.split('/').pop() || f;
            const title = humanizeSegment(base).slice(0, 22);
            if (seenLabels.has(title.toLowerCase()) && sorted.length > maxCount) continue;
            seenLabels.add(title.toLowerCase());
            nodes.push({
                id: `${prefix}_${idx}`,
                title,
                path: f,
                fileLabel: base.length > 18 ? `${base.slice(0, 16)}…` : base,
                type: 'blob',
                row: hasHub && idx === 0 ? 0 : hasHub ? 1 : 0,
            });
            idx++;
        }
        return nodes;
    };

    const groups: ArchitectureGroup[] = [];
    const edges: ArchitectureEdge[] = [];

    const hasUi = uiFiles.length > 0;
    const uiNodes = toNodes(uiFiles, 'ui', 6, uiFiles.length >= 3);
    if (uiNodes.length > 0) {
        groups.push({
            id: 'ui',
            title: 'USER EXPERIENCE',
            tone: 'blue',
            nodes: uiNodes,
        });
    }

    const midNodes = toNodes(logicFiles, 'core', 5, false);
    if (midNodes.length > 0) {
        groups.push({
            id: 'core',
            title: 'LOGIC AND SERVICES',
            tone: 'green',
            nodes: midNodes,
        });
    }

    const apiNodes = toNodes(apiFiles, 'api', 6, false);
    if (apiNodes.length > 0) {
        groups.push({
            id: 'api',
            title: 'API AND OPERATIONS',
            tone: 'amber',
            nodes: apiNodes,
        });
    }

    const dataNodes = toNodes(dataFiles, 'data', 4, false);
    if (dataNodes.length > 0) {
        groups.push({
            id: 'data',
            title: 'DATA AND PERSISTENCE',
            tone: 'purple',
            nodes: dataNodes,
        });
    }

    const cfgNodes = toNodes(configFiles, 'cfg', 4, false);
    if (cfgNodes.length > 0 && (groups.length < 4 || configFiles.length >= 2)) {
        groups.push({
            id: 'cfg',
            title: 'CONFIG AND TOOLING',
            tone: 'indigo',
            nodes: cfgNodes,
        });
    }

    if (groups.length === 0) {
        groups.push({
            id: 'root',
            title: repo.toUpperCase(),
            tone: 'blue',
            nodes: [
                {
                    id: 'root_0',
                    title: 'Repository root',
                    path: '',
                    fileLabel: `${repo}/`,
                    type: 'tree',
                    row: 0,
                },
            ],
        });
    }

    // Actor label
    const actorLabel = hasUi ? 'End user' : apiFiles.length > 0 ? 'API client' : 'Developer';
    const actorId = 'actor_user';

    // Actor -> first node
    edges.push({
        from: actorId,
        to: groups[0].nodes[0].id,
        label: hasUi ? 'opens app' : 'invokes',
        style: 'solid',
    });

    // Intra-group hub -> children edges
    for (const g of groups) {
        const hubs = g.nodes.filter((n) => n.row === 0);
        const children = g.nodes.filter((n) => n.row === 1);
        if (hubs.length > 0 && children.length > 0) {
            for (const c of children) {
                edges.push({
                    from: hubs[0].id,
                    to: c.id,
                    label: 'renders',
                    style: 'solid',
                });
            }
        }
    }

    // Connect UI hub -> Core/Logic nodes
    if (uiNodes.length > 0 && midNodes.length > 0) {
        edges.push({
            from: uiNodes[0].id,
            to: midNodes[0].id,
            label: 'coordinates',
            style: 'solid',
        });
    }

    // Connect Core/Logic -> API routes
    if (midNodes.length > 0 && apiNodes.length > 0) {
        apiNodes.forEach((apiNode, idx) => {
            const srcNode = midNodes[0];
            edges.push({
                from: srcNode.id,
                to: apiNode.id,
                label: idx === 0 ? 'calls API' : 'requests',
                style: idx === apiNodes.length - 1 && apiNodes.length > 2 ? 'dashed' : 'solid',
            });
        });
    } else if (uiNodes.length > 0 && apiNodes.length > 0) {
        apiNodes.slice(0, 3).forEach((apiNode, idx) => {
            const srcNode = uiNodes[Math.min(idx, uiNodes.length - 1)];
            edges.push({
                from: srcNode.id,
                to: apiNode.id,
                label: 'calls',
                style: 'solid',
            });
        });
    }

    // Connect last UI child -> last API node as dashed async flow (like uploads/events)
    if (uiNodes.length >= 3 && midNodes.length > 0 && apiNodes.length >= 2) {
        const lastUi = uiNodes[uiNodes.length - 1];
        const lastApi = apiNodes[apiNodes.length - 1];
        if (!edges.some((e) => e.from === lastUi.id && e.to === lastApi.id)) {
            edges.push({
                from: lastUi.id,
                to: lastApi.id,
                label: 'triggers',
                style: 'dashed',
            });
        }
    }

    // Connect API / Logic -> Data nodes
    if (dataNodes.length > 0) {
        const callers = apiNodes.length > 0 ? apiNodes : midNodes;
        dataNodes.forEach((dn, idx) => {
            if (callers.length > 0) {
                const caller = callers[Math.min(idx, callers.length - 1)];
                edges.push({
                    from: caller.id,
                    to: dn.id,
                    label: idx === 0 ? 'reads / writes' : 'persists',
                    style: 'solid',
                });
            }
        });
    }

    // Connect Config -> primary entry / backend
    if (cfgNodes.length > 0 && groups.length > 1) {
        const targetGroup = apiNodes[0] || midNodes[0] || uiNodes[0];
        if (targetGroup && !edges.some((e) => e.from === cfgNodes[0].id && e.to === targetGroup.id)) {
            edges.push({
                from: cfgNodes[0].id,
                to: targetGroup.id,
                label: 'configures',
                style: 'dashed',
            });
        }
    }

    return {
        actor: { id: actorId, label: actorLabel },
        groups,
        edges,
        source: 'auto',
    };
}

function escapeMermaid(str: string): string {
    return (str || '').replace(/"/g, "'").replace(/[<>`]/g, '').replace(/\r?\n/g, ' ').trim();
}

/**
 * Convert an ArchitectureGraph into clean Mermaid flowchart source for Copy / Code drawer.
 */
export function graphToMermaidCode(
    graph: ArchitectureGraph,
    owner: string,
    repo: string,
    defaultBranch: string
): string {
    const lines: string[] = ['flowchart TD'];
    lines.push(`  ${graph.actor.id}(("${escapeMermaid(graph.actor.label)}"))`);

    for (const group of graph.groups) {
        lines.push(`  subgraph ${group.id}["${escapeMermaid(group.title)}"]`);
        lines.push('    direction LR');
        for (const node of group.nodes) {
            const label = `${escapeMermaid(node.title)}\\n${escapeMermaid(node.fileLabel)}`;
            lines.push(`    ${node.id}["${label}"]`);
        }
        lines.push('  end');
    }

    for (const edge of graph.edges) {
        const lbl = escapeMermaid(edge.label);
        if (edge.style === 'dashed') {
            lines.push(lbl ? `  ${edge.from} -. "${lbl}" .-> ${edge.to}` : `  ${edge.from} -.-> ${edge.to}`);
        } else {
            lines.push(lbl ? `  ${edge.from} -- "${lbl}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
        }
    }

    for (const group of graph.groups) {
        for (const node of group.nodes) {
            if (node.path) {
                const url = githubNodeUrl(owner, repo, defaultBranch, node.path, node.type);
                lines.push(`  click ${node.id} "${url}" _blank`);
            }
        }
    }

    return lines.join('\n');
}
