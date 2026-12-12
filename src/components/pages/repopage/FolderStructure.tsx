"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
    Download,
    ExternalLink,
    GitBranch,
    ImageDown,
    Loader2,
    Maximize2,
    Network,
    RotateCcw,
    Search,
    Sparkles,
    X,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import { toast } from "sonner";
import { getStoredApiKey } from "@/lib/apiKey";
import { getStoredChat } from "@/lib/repoStorage";
import {
    ArchitectureGraph,
    ArchitectureNode,
    buildFallbackArchitectureGraph,
    RepoTreeItem,
    ToneKind,
} from "@/lib/repoDiagram";
import ArchitectureCanvas from "./ArchitectureCanvas";

const TONE_DOT_COLORS: Record<ToneKind, string> = {
    blue: "bg-zinc-400",
    green: "bg-zinc-500",
    amber: "bg-zinc-300",
    purple: "bg-zinc-400",
    indigo: "bg-zinc-500",
};

function parseOwnerRepo(url: string): [string, string] {
    const match = url.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
    if (match) {
        return [match[1], match[2].replace(/\.git$/i, "")];
    }
    const parts = url.replace(/\/+$/, "").split("/");
    return [parts[parts.length - 2] || "", (parts[parts.length - 1] || "").replace(/\.git$/i, "")];
}

function getGithubHeaders(): HeadersInit {
    return process.env.NEXT_PUBLIC_GITHUB_TOKEN
        ? {
              Authorization: `Bearer ${process.env.NEXT_PUBLIC_GITHUB_TOKEN}`,
              Accept: "application/vnd.github.v3+json",
          }
        : { Accept: "application/vnd.github.v3+json" };
}

const MAX_SCALE = 2.5;

function FolderStructure({ URL, isActive = true }: { URL: string; isActive?: boolean }) {
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme !== "light";

    const [rawTree, setRawTree] = useState<RepoTreeItem[] | null>(null);
    const [defaultBranch, setDefaultBranch] = useState<string>("main");
    const [graph, setGraph] = useState<ArchitectureGraph | null>(null);
    const [generatingAi, setGeneratingAi] = useState(false);
    const [aiFallbackReason, setAiFallbackReason] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [exportingPng, setExportingPng] = useState(false);
    const [hoveredNode, setHoveredNode] = useState<
        (ArchitectureNode & { url: string; tone: ToneKind }) | null
    >(null);

    // Zoom state — default is 100%, canvas expands to full diagram height & scrolls naturally
    const [scale, setScale] = useState(1);
    const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 960, h: 720 });
    const [minScale, setMinScale] = useState(0.5);

    const scaleRef = useRef(1);
    const minScaleRef = useRef(0.5);
    const canvasRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);
    const requestedRepoRef = useRef<string | null>(null);

    const updateScale = useCallback((next: number) => {
        scaleRef.current = next;
        setScale(next);
    }, []);

    const [owner, repo] = useMemo(() => parseOwnerRepo(URL), [URL]);

    const fileCount = useMemo(() => {
        if (!rawTree) return 0;
        let count = 0;
        for (const item of rawTree) {
            if (item.type === "blob") count++;
        }
        return count;
    }, [rawTree]);

    // Fetch GitHub repo default branch + file tree
    useEffect(() => {
        if (!owner || !repo) return;
        let cancelled = false;

        async function fetchRepoTree() {
            setError(null);
            setRawTree(null);
            setGraph(null);
            setAiFallbackReason(null);
            requestedRepoRef.current = null;
            try {
                const headers = getGithubHeaders();
                let branch = "main";

                try {
                    const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
                        headers,
                    });
                    if (metaRes.ok) {
                        const meta = await metaRes.json();
                        if (meta?.default_branch) {
                            branch = meta.default_branch;
                        }
                    }
                } catch {
                    // Fallback to main / master
                }

                let response = await fetch(
                    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
                    { headers }
                );

                if (response.status === 404 && branch !== "main") {
                    branch = "main";
                    response = await fetch(
                        `https://api.github.com/repos/${owner}/${repo}/git/trees/main?recursive=1`,
                        { headers }
                    );
                }

                if (response.status === 404) {
                    branch = "master";
                    response = await fetch(
                        `https://api.github.com/repos/${owner}/${repo}/git/trees/master?recursive=1`,
                        { headers }
                    );
                }

                const data = await response.json();
                if (!data?.tree || !Array.isArray(data.tree)) {
                    throw new Error(data?.message || "Repository structure not available.");
                }

                if (!cancelled) {
                    setDefaultBranch(branch);
                    setRawTree(data.tree);
                }
            } catch (err: any) {
                if (!cancelled) {
                    console.error(err);
                    setError(err.message || "Failed to load repository data.");
                }
            }
        }

        fetchRepoTree();
        return () => {
            cancelled = true;
        };
    }, [owner, repo]);

    // Fetch semantic AI architecture diagram (cached 7 days in Redis on backend)
    const fetchAiDiagram = useCallback(
        async (treeItems: RepoTreeItem[], branch: string) => {
            setGeneratingAi(true);
            setAiFallbackReason(null);
            try {
                const customApiKey = getStoredApiKey();
                const storedSessionId = getStoredChat(URL)?.sessionId;
                const filePaths = treeItems
                    .filter((item) => item.type === "blob" && item.path)
                    .map((item) => item.path);

                const res = await fetch("/api/architecture-diagram", {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        ...(customApiKey ? { "x-custom-api-key": customApiKey } : {}),
                    },
                    body: JSON.stringify({
                        url: URL,
                        file_paths: filePaths,
                        default_branch: branch,
                        session_id: storedSessionId || undefined,
                        custom_api_key: customApiKey || undefined,
                    }),
                });

                const data = await res.json().catch(() => ({}));
                if (!res.ok || !Array.isArray(data?.groups) || data.groups.length === 0) {
                    throw new Error(data?.message || data?.detail || "AI diagram unavailable");
                }

                setGraph({
                    actor: data.actor,
                    groups: data.groups,
                    edges: Array.isArray(data.edges) ? data.edges : [],
                    source: "ai",
                    cached: Boolean(data.cached),
                });
            } catch (err: any) {
                const reason = err?.message || "Using auto layout";
                console.warn("Falling back to auto architecture layout:", reason);
                setAiFallbackReason(reason);
                setGraph(buildFallbackArchitectureGraph(treeItems, owner, repo));
            } finally {
                setGeneratingAi(false);
            }
        },
        [URL, owner, repo]
    );

    // Trigger diagram generation once tree is loaded and tab is active
    useEffect(() => {
        if (!rawTree || !isActive) return;
        const repoKey = `${owner}/${repo}`;
        if (requestedRepoRef.current === repoKey) return;
        requestedRepoRef.current = repoKey;
        fetchAiDiagram(rawTree, defaultBranch);
    }, [rawTree, isActive, owner, repo, defaultBranch, fetchAiDiagram]);

    // Measure native SVG dimensions so the scrollable stage matches full diagram height
    const measureSvg = useCallback(() => {
        const svgEl = svgRef.current;
        if (!svgEl) return null;
        const vb = svgEl.viewBox?.baseVal;
        const w = (vb && vb.width > 0 ? vb.width : svgEl.getBoundingClientRect().width) || 960;
        const h = (vb && vb.height > 0 ? vb.height : svgEl.getBoundingClientRect().height) || 720;
        setStageSize({ w, h });
        return { w, h };
    }, []);

    // Fit width cleanly (also updates zoom-out floor)
    const fitToView = useCallback(() => {
        const canvas = canvasRef.current;
        const dims = measureSvg();
        if (!canvas || !dims) return;
        const cRect = canvas.getBoundingClientRect();
        if (cRect.width === 0) return;

        const padX = 48;
        const fitScale = Math.max(0.5, Math.min(1.15, (cRect.width - padX) / dims.w));
        const computedMin = Math.max(0.45, Math.min(fitScale * 0.85, 0.8));
        minScaleRef.current = computedMin;
        setMinScale(computedMin);
        updateScale(fitScale);
        canvas.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }, [measureSvg, updateScale]);

    // Default to 100% scale at full diagram height so users scroll naturally
    useEffect(() => {
        if (!graph || !isActive) return;
        const id = requestAnimationFrame(() => {
            const dims = measureSvg();
            const canvas = canvasRef.current;
            if (dims && canvas) {
                const cRect = canvas.getBoundingClientRect();
                const fitScale = cRect.width > 0 ? (cRect.width - 48) / dims.w : 0.75;
                const computedMin = Math.max(0.45, Math.min(fitScale * 0.85, 0.8));
                minScaleRef.current = computedMin;
                setMinScale(computedMin);
            }
            updateScale(1);
            canvas?.scrollTo({ top: 0 });
        });
        return () => cancelAnimationFrame(id);
    }, [graph, isActive, measureSvg, updateScale]);

    // Normal wheel scrolls naturally; Ctrl/Cmd + Wheel (or pinch) zooms slowly at the cursor
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const onWheel = (e: WheelEvent) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const cursorX = e.clientX - rect.left;
            const cursorY = e.clientY - rect.top;

            const unitMultiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1;
            const rawDelta = Math.max(-100, Math.min(100, e.deltaY * unitMultiplier));
            const factor = Math.exp(-rawDelta * 0.0012);

            const prevScale = scaleRef.current;
            const nextScale = Math.max(minScaleRef.current, Math.min(MAX_SCALE, prevScale * factor));
            if (nextScale === prevScale) return;

            const ratio = nextScale / prevScale;
            const contentX = canvas.scrollLeft + cursorX;
            const contentY = canvas.scrollTop + cursorY;

            updateScale(nextScale);
            requestAnimationFrame(() => {
                canvas.scrollLeft = contentX * ratio - cursorX;
                canvas.scrollTop = contentY * ratio - cursorY;
            });
        };

        canvas.addEventListener("wheel", onWheel, { passive: false });
        return () => canvas.removeEventListener("wheel", onWheel);
    }, [graph, updateScale]);

    const zoomBy = (factor: number) => {
        const canvas = canvasRef.current;
        const prevScale = scaleRef.current;
        const nextScale = Math.max(minScaleRef.current, Math.min(MAX_SCALE, prevScale * factor));
        if (nextScale === prevScale) return;
        if (!canvas) {
            updateScale(nextScale);
            return;
        }
        const cx = canvas.clientWidth / 2;
        const cy = canvas.clientHeight / 2;
        const ratio = nextScale / prevScale;
        const contentX = canvas.scrollLeft + cx;
        const contentY = canvas.scrollTop + cy;
        updateScale(nextScale);
        requestAnimationFrame(() => {
            canvas.scrollLeft = contentX * ratio - cx;
            canvas.scrollTop = contentY * ratio - cy;
        });
    };

    const handleDownloadSvg = () => {
        const svgEl = svgRef.current;
        if (!svgEl) return;
        const serializer = new XMLSerializer();
        const source = serializer.serializeToString(svgEl);
        const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.download = `${repo}-diagram.svg`;
        link.click();
        window.URL.revokeObjectURL(link.href);
        toast.success("Downloaded SVG diagram");
    };

    const handleDownloadPng = async () => {
        const svgEl = svgRef.current;
        if (!svgEl) return;
        setExportingPng(true);
        try {
            const vb = svgEl.viewBox?.baseVal;
            const width = Math.ceil((vb && vb.width > 0 ? vb.width : svgEl.getBoundingClientRect().width) || 1200);
            const height = Math.ceil((vb && vb.height > 0 ? vb.height : svgEl.getBoundingClientRect().height) || 900);
            const padding = 36;
            const exportScale = 2;

            const clone = svgEl.cloneNode(true) as SVGSVGElement;
            clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
            clone.setAttribute("width", String(width));
            clone.setAttribute("height", String(height));

            const serializer = new XMLSerializer();
            const svgString = serializer.serializeToString(clone);
            const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

            await new Promise<void>((resolve, reject) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    canvas.width = (width + padding * 2) * exportScale;
                    canvas.height = (height + padding * 2) * exportScale;
                    const ctx = canvas.getContext("2d");
                    if (!ctx) return reject(new Error("Canvas unavailable"));
                    ctx.scale(exportScale, exportScale);
                    ctx.fillStyle = isDark ? "#09090b" : "#fcfcfc";
                    ctx.fillRect(0, 0, width + padding * 2, height + padding * 2);
                    ctx.drawImage(img, padding, padding, width, height);
                    const pngUrl = canvas.toDataURL("image/png");
                    const link = document.createElement("a");
                    link.href = pngUrl;
                    link.download = `${repo}-diagram.png`;
                    link.click();
                    resolve();
                };
                img.onerror = () => reject(new Error("Failed to rasterize SVG"));
                img.src = svgDataUrl;
            });

            toast.success("Exported PNG diagram");
        } catch (err) {
            console.error(err);
            toast.error("PNG export failed — try SVG instead");
        } finally {
            setExportingPng(false);
        }
    };

    if (error) {
        return (
            <div className="p-8 flex h-full w-full items-center justify-center rounded-lg">
                <p className="text-destructive text-sm font-medium">Error: {error}</p>
            </div>
        );
    }

    if (!rawTree) {
        return (
            <div className="p-8 flex h-full w-full flex-col gap-3 items-center justify-center bg-background rounded-lg">
                <Loader2 className="animate-spin h-6 w-6 text-primary" />
                <p className="text-xs text-muted-foreground">Loading repository structure...</p>
            </div>
        );
    }

    return (
        <div className="relative px-3 pt-18 pb-4 md:px-5 flex h-full w-full flex-col overflow-hidden bg-background">
            {/* Header & Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 shrink-0">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg md:text-xl font-semibold tracking-tight flex items-center gap-2">
                        <Network className="w-5 h-5 text-primary" />
                        <span>Diagram</span>
                    </h2>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5">
                            <GitBranch className="w-3 h-3" />
                            {defaultBranch}
                        </span>
                        <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5">
                            {fileCount} files
                        </span>
                        {graph?.source === "ai" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-foreground">
                                <Sparkles className="w-3 h-3" />
                                AI Architecture
                            </span>
                        ) : graph?.source === "auto" ? (
                            <span
                                title={aiFallbackReason || "Generated from repository structure"}
                                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-muted-foreground"
                            >
                                Auto Layout
                            </span>
                        ) : null}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Search */}
                    <div className="relative flex-1 sm:flex-none sm:w-52">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Highlight component..."
                            className="w-full h-8 pl-8 pr-7 text-xs rounded-lg border border-border bg-muted/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Export actions */}
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleDownloadSvg}
                            disabled={!graph}
                            className="h-8 px-2.5 text-xs gap-1.5 cursor-pointer"
                            title="Download SVG"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">SVG</span>
                        </Button>
                        <Button
                            type="button"
                            variant="default"
                            size="sm"
                            onClick={handleDownloadPng}
                            disabled={!graph || exportingPng}
                            className="h-8 px-2.5 text-xs gap-1.5 cursor-pointer"
                            title="Export PNG"
                        >
                            {exportingPng ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                                <ImageDown className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">PNG</span>
                        </Button>
                    </div>
                </div>
            </div>

            {/* Scrollable Diagram Canvas — full diagram height at 100% default scale */}
            <div className="relative flex-1 min-h-0 w-full rounded-xl border border-border overflow-hidden bg-background">
                <div
                    ref={canvasRef}
                    className="h-full w-full overflow-auto"
                    style={{
                        backgroundImage: isDark
                            ? "radial-gradient(circle, rgba(255,255,255,0.065) 1px, transparent 1px)"
                            : "radial-gradient(circle, rgba(24,24,27,0.08) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                    }}
                >
                    {graph && (
                        <div
                            className="mx-auto flex items-start justify-center py-6 px-4"
                            style={{
                                minWidth: "100%",
                                width: Math.ceil(stageSize.w * scale) + 32,
                                height: Math.ceil(stageSize.h * scale) + 88,
                            }}
                        >
                            <div
                                className="origin-top-left shrink-0"
                                style={{
                                    width: stageSize.w,
                                    height: stageSize.h,
                                    transform: `scale(${scale})`,
                                }}
                            >
                                <ArchitectureCanvas
                                    graph={graph}
                                    owner={owner}
                                    repo={repo}
                                    defaultBranch={defaultBranch}
                                    isDark={isDark}
                                    searchQuery={search}
                                    svgRef={svgRef}
                                    onHoverNode={setHoveredNode}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Loading Overlay */}
                {generatingAi && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-background/75 backdrop-blur-sm z-20">
                        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                            <span>Analyzing repository architecture...</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Mapping components, API flows, and persistence layers
                        </p>
                    </div>
                )}

                {/* Hover Node Tooltip */}
                <AnimatePresence>
                    {hoveredNode && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.12 }}
                            className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-2 rounded-lg border border-border bg-card/95 backdrop-blur-md px-3 py-1.5 shadow-md text-xs"
                        >
                            <span
                                className={clsx(
                                    "w-2 h-2 rounded-full shrink-0",
                                    TONE_DOT_COLORS[hoveredNode.tone]
                                )}
                            />
                            <span className="font-medium text-foreground">{hoveredNode.title}</span>
                            <span className="text-muted-foreground font-mono text-[11px]">
                                {hoveredNode.path || "/"}
                            </span>
                            <span className="text-foreground flex items-center gap-1 text-[11px]">
                                <ExternalLink className="w-3 h-3" />
                                GitHub
                            </span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Bottom-left Hint */}
                {graph && (
                    <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden md:flex items-center rounded-full border border-border bg-card/90 backdrop-blur-md px-3 py-1.5 shadow-sm">
                        <span className="text-[11px] text-muted-foreground">
                            Scroll to explore · Ctrl/⌘ + Scroll to zoom · Hover card to highlight · Click to open on GitHub
                        </span>
                    </div>
                )}

                {/* Bottom-right Floating Zoom Controls */}
                <div className="absolute bottom-3 right-3 z-20 flex items-center gap-0.5 rounded-full border border-border bg-card/90 backdrop-blur-md p-1 shadow-md">
                    <button
                        type="button"
                        onClick={() => zoomBy(1 / 1.12)}
                        disabled={scale <= minScale + 0.001}
                        className="p-1.5 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                        title="Zoom out"
                    >
                        <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-[11px] font-mono tabular-nums text-foreground min-w-[46px] text-center">
                        {Math.round(scale * 100)}%
                    </span>
                    <button
                        type="button"
                        onClick={() => zoomBy(1.12)}
                        disabled={scale >= MAX_SCALE - 0.001}
                        className="p-1.5 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                        title="Zoom in"
                    >
                        <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-border mx-0.5" />
                    <button
                        type="button"
                        onClick={fitToView}
                        className="p-1.5 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Fit width"
                    >
                        <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => updateScale(1)}
                        className="p-1.5 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Reset zoom to 100%"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default FolderStructure;
