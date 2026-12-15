"use client";

import React, { useMemo, useState } from "react";
import {
    ArchitectureEdge,
    ArchitectureGraph,
    ArchitectureNode,
    githubNodeUrl,
    ToneKind,
} from "@/lib/repoDiagram";

type Props = {
    graph: ArchitectureGraph;
    owner: string;
    repo: string;
    defaultBranch: string;
    isDark: boolean;
    searchQuery: string;
    svgRef?: React.RefObject<SVGSVGElement | null>;
    onHoverNode?: (node: (ArchitectureNode & { url: string; tone: ToneKind }) | null) => void;
    shouldIgnoreClick?: () => boolean;
};

type TonePalette = {
    groupFill: string;
    groupStroke: string;
    groupTitle: string;
    cardTop: string;
    cardBottom: string;
    cardStroke: string;
    cardTitle: string;
    chipFill: string;
    chipStroke: string;
    chipText: string;
    hoverStroke: string;
    hoverGlow: string;
};

// Monochrome zinc palettes matched directly to GitBuster's globals.css theme tokens
const DARK_PALETTES: Record<ToneKind, TonePalette> = {
    blue: {
        groupFill: "rgba(255, 255, 255, 0.025)",
        groupStroke: "rgba(255, 255, 255, 0.10)",
        groupTitle: "#d4d4d8",
        cardTop: "#1f1f23",
        cardBottom: "#18181b",
        cardStroke: "rgba(255, 255, 255, 0.12)",
        cardTitle: "#fafafa",
        chipFill: "#111114",
        chipStroke: "rgba(255, 255, 255, 0.09)",
        chipText: "#a1a1aa",
        hoverStroke: "#f4f4f5",
        hoverGlow: "rgba(244, 244, 245, 0.22)",
    },
    green: {
        groupFill: "rgba(255, 255, 255, 0.032)",
        groupStroke: "rgba(255, 255, 255, 0.11)",
        groupTitle: "#d4d4d8",
        cardTop: "#1f1f23",
        cardBottom: "#18181b",
        cardStroke: "rgba(255, 255, 255, 0.12)",
        cardTitle: "#fafafa",
        chipFill: "#111114",
        chipStroke: "rgba(255, 255, 255, 0.09)",
        chipText: "#a1a1aa",
        hoverStroke: "#f4f4f5",
        hoverGlow: "rgba(244, 244, 245, 0.22)",
    },
    amber: {
        groupFill: "rgba(255, 255, 255, 0.025)",
        groupStroke: "rgba(255, 255, 255, 0.10)",
        groupTitle: "#d4d4d8",
        cardTop: "#1f1f23",
        cardBottom: "#18181b",
        cardStroke: "rgba(255, 255, 255, 0.12)",
        cardTitle: "#fafafa",
        chipFill: "#111114",
        chipStroke: "rgba(255, 255, 255, 0.09)",
        chipText: "#a1a1aa",
        hoverStroke: "#f4f4f5",
        hoverGlow: "rgba(244, 244, 245, 0.22)",
    },
    purple: {
        groupFill: "rgba(255, 255, 255, 0.032)",
        groupStroke: "rgba(255, 255, 255, 0.11)",
        groupTitle: "#d4d4d8",
        cardTop: "#1f1f23",
        cardBottom: "#18181b",
        cardStroke: "rgba(255, 255, 255, 0.12)",
        cardTitle: "#fafafa",
        chipFill: "#111114",
        chipStroke: "rgba(255, 255, 255, 0.09)",
        chipText: "#a1a1aa",
        hoverStroke: "#f4f4f5",
        hoverGlow: "rgba(244, 244, 245, 0.22)",
    },
    indigo: {
        groupFill: "rgba(255, 255, 255, 0.025)",
        groupStroke: "rgba(255, 255, 255, 0.10)",
        groupTitle: "#d4d4d8",
        cardTop: "#1f1f23",
        cardBottom: "#18181b",
        cardStroke: "rgba(255, 255, 255, 0.12)",
        cardTitle: "#fafafa",
        chipFill: "#111114",
        chipStroke: "rgba(255, 255, 255, 0.09)",
        chipText: "#a1a1aa",
        hoverStroke: "#f4f4f5",
        hoverGlow: "rgba(244, 244, 245, 0.22)",
    },
};

const LIGHT_PALETTES: Record<ToneKind, TonePalette> = {
    blue: {
        groupFill: "#f4f4f5",
        groupStroke: "#e4e4e7",
        groupTitle: "#3f3f46",
        cardTop: "#ffffff",
        cardBottom: "#fafafa",
        cardStroke: "#d4d4d8",
        cardTitle: "#09090b",
        chipFill: "#f4f4f5",
        chipStroke: "#e4e4e7",
        chipText: "#52525b",
        hoverStroke: "#18181b",
        hoverGlow: "rgba(24, 24, 27, 0.16)",
    },
    green: {
        groupFill: "#f4f4f5",
        groupStroke: "#e4e4e7",
        groupTitle: "#3f3f46",
        cardTop: "#ffffff",
        cardBottom: "#fafafa",
        cardStroke: "#d4d4d8",
        cardTitle: "#09090b",
        chipFill: "#f4f4f5",
        chipStroke: "#e4e4e7",
        chipText: "#52525b",
        hoverStroke: "#18181b",
        hoverGlow: "rgba(24, 24, 27, 0.16)",
    },
    amber: {
        groupFill: "#f4f4f5",
        groupStroke: "#e4e4e7",
        groupTitle: "#3f3f46",
        cardTop: "#ffffff",
        cardBottom: "#fafafa",
        cardStroke: "#d4d4d8",
        cardTitle: "#09090b",
        chipFill: "#f4f4f5",
        chipStroke: "#e4e4e7",
        chipText: "#52525b",
        hoverStroke: "#18181b",
        hoverGlow: "rgba(24, 24, 27, 0.16)",
    },
    purple: {
        groupFill: "#f4f4f5",
        groupStroke: "#e4e4e7",
        groupTitle: "#3f3f46",
        cardTop: "#ffffff",
        cardBottom: "#fafafa",
        cardStroke: "#d4d4d8",
        cardTitle: "#09090b",
        chipFill: "#f4f4f5",
        chipStroke: "#e4e4e7",
        chipText: "#52525b",
        hoverStroke: "#18181b",
        hoverGlow: "rgba(24, 24, 27, 0.16)",
    },
    indigo: {
        groupFill: "#f4f4f5",
        groupStroke: "#e4e4e7",
        groupTitle: "#3f3f46",
        cardTop: "#ffffff",
        cardBottom: "#fafafa",
        cardStroke: "#d4d4d8",
        cardTitle: "#09090b",
        chipFill: "#f4f4f5",
        chipStroke: "#e4e4e7",
        chipText: "#52525b",
        hoverStroke: "#18181b",
        hoverGlow: "rgba(24, 24, 27, 0.16)",
    },
};

const GROUP_INDICATOR_COLORS: Record<ToneKind, string> = {
    blue: "#71717a",
    green: "#a1a1aa",
    amber: "#52525b",
    purple: "#d4d4d8",
    indigo: "#71717a",
};

type PlacedNode = {
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    cx: number;
    cy: number;
    groupIdx: number; // -1 for actor
    row: number;
    tone: ToneKind;
    isActor: boolean;
    titleLines: string[];
    fileLabel: string;
    raw?: ArchitectureNode;
    url?: string;
};

type PlacedGroup = {
    id: string;
    title: string;
    tone: ToneKind;
    x: number;
    y: number;
    w: number;
    h: number;
    idx: number;
};

type RoutedEdge = {
    idx: number;
    edge: ArchitectureEdge;
    d: string;
    labelX: number;
    labelY: number;
};

function wrapTitle(text: string, maxCharsPerLine = 15, maxLines = 2): string[] {
    const words = text.trim().split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (candidate.length <= maxCharsPerLine) {
            current = candidate;
        } else {
            if (current) lines.push(current);
            current = word;
            if (lines.length === maxLines - 1) {
                break;
            }
        }
    }
    if (current) {
        const usedWordsCount = lines.join(" ").split(/\s+/).filter(Boolean).length;
        const remainder = words.slice(usedWordsCount).join(" ");
        const finalLine =
            remainder.length > maxCharsPerLine + 2
                ? `${remainder.slice(0, maxCharsPerLine + 1)}…`
                : remainder || current;
        lines.push(finalLine);
    }
    return lines.slice(0, maxLines);
}

/** Build a smooth SVG path with rounded orthogonal corners from a polyline of points. */
function buildRoundedPath(points: Array<{ x: number; y: number }>, radius = 10): string {
    if (points.length < 2) return "";
    // Remove duplicate consecutive points
    const pts: Array<{ x: number; y: number }> = [points[0]];
    for (let i = 1; i < points.length; i++) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) > 0.5) {
            pts.push(points[i]);
        }
    }
    if (pts.length < 2) return "";

    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const v1x = p1.x - p0.x;
        const v1y = p1.y - p0.y;
        const v2x = p2.x - p1.x;
        const v2y = p2.y - p1.y;
        const l1 = Math.hypot(v1x, v1y);
        const l2 = Math.hypot(v2x, v2y);
        if (l1 < 1 || l2 < 1) {
            d += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
            continue;
        }
        const r = Math.min(radius, l1 / 2, l2 / 2);
        const ax = p1.x - (v1x / l1) * r;
        const ay = p1.y - (v1y / l1) * r;
        const bx = p1.x + (v2x / l2) * r;
        const by = p1.y + (v2y / l2) * r;
        d += ` L ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
    return d;
}

function estimateLabelWidth(text: string): number {
    return Math.max(46, text.length * 6.8 + 20);
}

type RectBox = { x: number; y: number; w: number; h: number };

function rectsOverlap(a: RectBox, b: RectBox, pad = 8): boolean {
    return (
        a.x < b.x + b.w + pad &&
        a.x + a.w + pad > b.x &&
        a.y < b.y + b.h + pad &&
        a.y + a.h + pad > b.y
    );
}

function computeLayout(
    graph: ArchitectureGraph,
    owner: string,
    repo: string,
    defaultBranch: string
) {
    const CARD_W = 176;
    const CARD_GAP_X = 64;
    const ROW_GAP_Y = 108;
    const GROUP_PAD_X = 44;
    const GROUP_PAD_TOP = 56;
    const GROUP_PAD_BOTTOM = 34;
    const ACTOR_R = 44;
    const ACTOR_TO_GROUP_GAP = 84;
    const OUTER_GUTTER_STEP = 56;

    const nodesMap = new Map<string, PlacedNode>();
    const placedGroups: PlacedGroup[] = [];

    // Estimate group sizes first
    const groupLayouts = graph.groups.map((g, gIdx) => {
        const row0 = g.nodes.filter((n) => n.row === 0);
        const row1 = g.nodes.filter((n) => n.row >= 1);
        const rows = [row0, row1].filter((r) => r.length > 0);

        const rowHeights = rows.map((r) => {
            const maxLines = Math.max(1, ...r.map((n) => wrapTitle(n.title, 18, 2).length));
            return maxLines === 2 ? 88 : 72;
        });

        const rowWidths = rows.map(
            (r) => r.length * CARD_W + Math.max(0, r.length - 1) * CARD_GAP_X
        );
        const contentW = Math.max(320, ...rowWidths);
        const titleMinW = g.title.length * 8.2 + 64;
        const w = Math.max(contentW + GROUP_PAD_X * 2, titleMinW);
        const h =
            GROUP_PAD_TOP +
            rowHeights.reduce((a, b) => a + b, 0) +
            Math.max(0, rows.length - 1) * ROW_GAP_Y +
            GROUP_PAD_BOTTOM;

        return { g, gIdx, rows, rowHeights, w, h };
    });

    // Build quick lookup for group index and approximate X offset (to pick left vs right bypass side)
    const nodeGroupIdx = new Map<string, number>();
    const nodeApproxOffsetX = new Map<string, number>();
    nodeGroupIdx.set(graph.actor.id, -1);
    nodeApproxOffsetX.set(graph.actor.id, 0);

    groupLayouts.forEach((gl, gIdx) => {
        gl.rows.forEach((rowNodes) => {
            const rw = rowNodes.length * CARD_W + Math.max(0, rowNodes.length - 1) * CARD_GAP_X;
            let offset = -rw / 2 + CARD_W / 2;
            rowNodes.forEach((n) => {
                nodeGroupIdx.set(n.id, gIdx);
                nodeApproxOffsetX.set(n.id, offset);
                offset += CARD_W + CARD_GAP_X;
            });
        });
    });

    const adjGapCounts = new Map<number, number>();
    let leftBypassCount = 0;
    let rightBypassCount = 0;
    const bypassSideByEdge = new Map<number, "left" | "right">();

    graph.edges.forEach((e, i) => {
        const gf = nodeGroupIdx.get(e.from);
        const gt = nodeGroupIdx.get(e.to);
        if (gf === undefined || gt === undefined || gf === -1 || gt === -1 || gf === gt) return;
        if (Math.abs(gf - gt) > 1) {
            const avgX = ((nodeApproxOffsetX.get(e.from) || 0) + (nodeApproxOffsetX.get(e.to) || 0)) / 2;
            const side: "left" | "right" = avgX <= 0 ? "left" : "right";
            bypassSideByEdge.set(i, side);
            if (side === "left") leftBypassCount++;
            else rightBypassCount++;
        } else {
            const gapIdx = Math.min(gf, gt);
            adjGapCounts.set(gapIdx, (adjGapCounts.get(gapIdx) || 0) + 1);
        }
    });

    const maxGroupW = Math.max(460, ...groupLayouts.map((gl) => gl.w));
    const maxSideBypass = Math.max(leftBypassCount, rightBypassCount);
    const sideMargin = maxSideBypass > 0 ? maxSideBypass * OUTER_GUTTER_STEP + 170 : 110;
    const totalW = maxGroupW + sideMargin * 2;
    const centerX = totalW / 2;

    // Place actor circle
    const actorY = 44 + ACTOR_R;
    nodesMap.set(graph.actor.id, {
        id: graph.actor.id,
        x: centerX - ACTOR_R,
        y: actorY - ACTOR_R,
        w: ACTOR_R * 2,
        h: ACTOR_R * 2,
        cx: centerX,
        cy: actorY,
        groupIdx: -1,
        row: 0,
        tone: "blue",
        isActor: true,
        titleLines: wrapTitle(graph.actor.label, 12, 2),
        fileLabel: "",
    });

    // Place groups vertically centered with generous inter-group gaps sized per edge count
    let curY = actorY + ACTOR_R + ACTOR_TO_GROUP_GAP;
    const gapRanges: Array<{ top: number; bottom: number; idx: number }> = [];

    groupLayouts.forEach((gl, idx) => {
        const gx = centerX - gl.w / 2;
        placedGroups.push({
            id: gl.g.id,
            title: gl.g.title,
            tone: gl.g.tone,
            x: gx,
            y: curY,
            w: gl.w,
            h: gl.h,
            idx,
        });

        let ry = curY + GROUP_PAD_TOP;
        gl.rows.forEach((rowNodes, rIdx) => {
            const rh = gl.rowHeights[rIdx];
            const rw = rowNodes.length * CARD_W + Math.max(0, rowNodes.length - 1) * CARD_GAP_X;
            let nx = centerX - rw / 2;

            rowNodes.forEach((node) => {
                const url = githubNodeUrl(owner, repo, defaultBranch, node.path, node.type);
                nodesMap.set(node.id, {
                    id: node.id,
                    x: nx,
                    y: ry,
                    w: CARD_W,
                    h: rh,
                    cx: nx + CARD_W / 2,
                    cy: ry + rh / 2,
                    groupIdx: idx,
                    row: rIdx,
                    tone: gl.g.tone,
                    isActor: false,
                    titleLines: wrapTitle(node.title, 18, 2),
                    fileLabel: node.fileLabel || node.path.split("/").pop() || "",
                    raw: node,
                    url,
                });
                nx += CARD_W + CARD_GAP_X;
            });

            ry += rh + ROW_GAP_Y;
        });

        const groupBottom = curY + gl.h;
        if (idx < groupLayouts.length - 1) {
            const crossCount = adjGapCounts.get(idx) || 1;
            // Dedicated 32px vertical lane per cross-group edge -> spacious lines & zero label overlap!
            const gapH = Math.max(128, 64 + crossCount * 32);
            gapRanges.push({ top: groupBottom, bottom: groupBottom + gapH, idx });
            curY = groupBottom + gapH;
        } else {
            curY = groupBottom;
        }
    });

    const totalH = curY + 64;

    // Helper: find all placed nodes belonging to a specific group & row
    const nodesInGroupRow = (gIdx: number, row: number): PlacedNode[] =>
        [...nodesMap.values()].filter((n) => !n.isActor && n.groupIdx === gIdx && n.row === row);

    // Helper: pick an unobstructed X corridor through a blocking row (never slice through a card!)
    const findClearCorridorX = (preferX: number, blockingRow: PlacedNode[], group: PlacedGroup): number => {
        if (blockingRow.length === 0) return preferX;
        const pad = 12;
        const blocked = blockingRow.some((n) => preferX > n.x - pad && preferX < n.x + n.w + pad);
        if (!blocked) return preferX;

        const sorted = [...blockingRow].sort((a, b) => a.x - b.x);
        const candidates: number[] = [];
        // Left of first card
        candidates.push(group.x + 18);
        // Midpoints of gaps between adjacent cards
        for (let i = 0; i < sorted.length - 1; i++) {
            const gapLeft = sorted[i].x + sorted[i].w;
            const gapRight = sorted[i + 1].x;
            if (gapRight - gapLeft >= 18) {
                candidates.push((gapLeft + gapRight) / 2);
            }
        }
        // Right of last card
        candidates.push(group.x + group.w - 18);

        candidates.sort((a, b) => Math.abs(a - preferX) - Math.abs(b - preferX));
        return candidates[0];
    };

    // Distribute exit/entry ports evenly along card borders
    const outgoingByNode = new Map<string, number[]>();
    const incomingByNode = new Map<string, number[]>();
    graph.edges.forEach((e, i) => {
        if (!nodesMap.has(e.from) || !nodesMap.has(e.to)) return;
        if (!outgoingByNode.has(e.from)) outgoingByNode.set(e.from, []);
        if (!incomingByNode.has(e.to)) incomingByNode.set(e.to, []);
        outgoingByNode.get(e.from)!.push(i);
        incomingByNode.get(e.to)!.push(i);
    });

    outgoingByNode.forEach((idxs) => {
        idxs.sort((a, b) => {
            const ta = nodesMap.get(graph.edges[a].to)!;
            const tb = nodesMap.get(graph.edges[b].to)!;
            return ta.cx - tb.cx || a - b;
        });
    });
    incomingByNode.forEach((idxs) => {
        idxs.sort((a, b) => {
            const sa = nodesMap.get(graph.edges[a].from)!;
            const sb = nodesMap.get(graph.edges[b].from)!;
            return sa.cx - sb.cx || a - b;
        });
    });

    const portOffset = (node: PlacedNode, list: number[], edgeIdx: number): number => {
        if (node.isActor || list.length <= 1) return node.cx;
        const pos = list.indexOf(edgeIdx);
        const usable = node.w * 0.68;
        const start = node.cx - usable / 2;
        return start + (usable * pos) / (list.length - 1);
    };

    // Route every edge cleanly into non-overlapping lanes (never slicing through ANY card!)
    const gapLaneTracker = new Map<number, number>();
    const intraLaneTracker = new Map<string, number>();
    const sameRowLaneTracker = new Map<string, number>();
    const minGroupLeft = Math.min(...placedGroups.map((g) => g.x));
    const maxGroupRight = Math.max(...placedGroups.map((g) => g.x + g.w));
    let leftLaneUsed = 0;
    let rightLaneUsed = 0;

    type CandidateEdge = RoutedEdge & {
        segmentKind: "actor" | "intra" | "adjacent" | "bypass";
        minX?: number;
        maxX?: number;
        minY?: number;
        maxY?: number;
    };
    const routedEdges: CandidateEdge[] = [];

    graph.edges.forEach((edge, idx) => {
        const src = nodesMap.get(edge.from);
        const dst = nodesMap.get(edge.to);
        if (!src || !dst) return;

        const outList = outgoingByNode.get(edge.from) || [idx];
        const inList = incomingByNode.get(edge.to) || [idx];
        const sx = portOffset(src, outList, idx);
        const dx = portOffset(dst, inList, idx);

        let pts: Array<{ x: number; y: number }> = [];
        let labelX = (sx + dx) / 2;
        let labelY = (src.cy + dst.cy) / 2;
        let segmentKind: CandidateEdge["segmentKind"] = "adjacent";
        let minX: number | undefined;
        let maxX: number | undefined;
        let minY: number | undefined;
        let maxY: number | undefined;

        if (src.isActor) {
            segmentKind = "actor";
            const sy = src.y + src.h;
            const dy = dst.y;
            const midY = sy + (dy - sy) * 0.45;
            pts =
                Math.abs(src.cx - dx) < 2
                    ? [
                          { x: src.cx, y: sy },
                          { x: dx, y: dy },
                      ]
                    : [
                          { x: src.cx, y: sy },
                          { x: src.cx, y: midY },
                          { x: dx, y: midY },
                          { x: dx, y: dy },
                      ];
            labelX = Math.abs(src.cx - dx) < 2 ? src.cx : (src.cx + dx) / 2;
            labelY = midY;
        } else if (src.groupIdx === dst.groupIdx) {
            segmentKind = "intra";
            const intraKey = `${src.groupIdx}`;
            const intraPos = intraLaneTracker.get(intraKey) || 0;
            intraLaneTracker.set(intraKey, intraPos + 1);

            if (src.row === dst.row) {
                // Same-row edge: direct horizontal arrow if adjacent, else clean detour BELOW the row
                const goingRight = src.cx < dst.cx;
                const distX = Math.abs(src.cx - dst.cx);
                if (distX <= CARD_W + CARD_GAP_X + 8) {
                    const edgeY = src.cy;
                    const x1 = goingRight ? src.x + src.w : src.x;
                    const x2 = goingRight ? dst.x : dst.x + dst.w;
                    pts = [
                        { x: x1, y: edgeY },
                        { x: x2, y: edgeY },
                    ];
                    labelX = (x1 + x2) / 2;
                    labelY = src.y - 16;
                } else {
                    const rowKey = `${src.groupIdx}:${src.row}`;
                    const lane = sameRowLaneTracker.get(rowKey) || 0;
                    sameRowLaneTracker.set(rowKey, lane + 1);
                    const sy = src.y + src.h;
                    const dy = dst.y + dst.h;
                    const busY = Math.max(sy, dy) + 26 + lane * 26;
                    pts = [
                        { x: sx, y: sy },
                        { x: sx, y: busY },
                        { x: dx, y: busY },
                        { x: dx, y: dy },
                    ];
                    labelX = (sx + dx) / 2;
                    labelY = busY;
                }
            } else if (src.row < dst.row) {
                const sy = src.y + src.h;
                const dy = dst.y;
                const busY = sy + 18;
                pts = [
                    { x: sx, y: sy },
                    { x: sx, y: busY },
                    { x: dx, y: busY },
                    { x: dx, y: dy },
                ];
                labelX = dx;
                // Stagger across 3 vertical levels inside the 108px row gap
                const offsets = [26, 52, 76];
                labelY = dy - offsets[intraPos % offsets.length];
                minY = busY + 12;
                maxY = dy - 14;
            } else {
                const sy = src.y;
                const dy = dst.y + dst.h;
                const busY = dy + 20;
                pts = [
                    { x: sx, y: sy },
                    { x: sx, y: busY },
                    { x: dx, y: busY },
                    { x: dx, y: dy },
                ];
                labelX = dx;
                const offsets = [26, 52, 76];
                labelY = dy + offsets[intraPos % offsets.length];
                minY = dy + 14;
                maxY = sy - 14;
            }
        } else if (Math.abs(src.groupIdx - dst.groupIdx) > 1) {
            segmentKind = "bypass";
            const goingDown = src.groupIdx < dst.groupIdx;
            const side = bypassSideByEdge.get(idx) || "left";
            const laneIdx = side === "left" ? leftLaneUsed++ : rightLaneUsed++;
            const laneX =
                side === "left"
                    ? minGroupLeft - 48 - laneIdx * OUTER_GUTTER_STEP
                    : maxGroupRight + 48 + laneIdx * OUTER_GUTTER_STEP;

            const srcGroup = placedGroups[src.groupIdx];
            const dstGroup = placedGroups[dst.groupIdx];
            const srcLowerRow = nodesInGroupRow(src.groupIdx, 1);
            const dstUpperRow = nodesInGroupRow(dst.groupIdx, 0);

            // Exit cleanly into outer space (detour via inter-row gap if a lower/upper row sits in the way!)
            const exitPts: Array<{ x: number; y: number }> = [];
            let exitY = goingDown
                ? srcGroup.y + srcGroup.h + 22 + laneIdx * 12
                : srcGroup.y - 22 - laneIdx * 12;

            if (goingDown && src.row === 0 && srcLowerRow.length > 0) {
                const midY = src.y + src.h + 20;
                exitPts.push({ x: sx, y: src.y + src.h }, { x: sx, y: midY });
                exitY = midY;
            } else if (!goingDown && src.row > 0) {
                const midY = src.y - 20;
                exitPts.push({ x: sx, y: src.y }, { x: sx, y: midY });
                exitY = midY;
            } else {
                const sy = goingDown ? src.y + src.h : src.y;
                exitPts.push({ x: sx, y: sy }, { x: sx, y: exitY });
            }

            const enterPts: Array<{ x: number; y: number }> = [];
            let enterY = goingDown
                ? dstGroup.y - 24 - laneIdx * 12
                : dstGroup.y + dstGroup.h + 24 + laneIdx * 12;

            if (goingDown && dst.row > 0 && dstUpperRow.length > 0) {
                const midY = dst.y - 20;
                enterY = midY;
                enterPts.push({ x: dx, y: midY }, { x: dx, y: dst.y });
            } else {
                const dy = goingDown ? dst.y : dst.y + dst.h;
                enterPts.push({ x: dx, y: enterY }, { x: dx, y: dy });
            }

            pts = [...exitPts, { x: laneX, y: exitY }, { x: laneX, y: enterY }, ...enterPts];
            labelX = laneX;
            const totalSpan = enterY - exitY;
            const frac = 0.22 + (laneIdx % 3) * 0.28;
            labelY = exitY + totalSpan * frac;
            minY = Math.min(exitY, enterY) + 20;
            maxY = Math.max(exitY, enterY) - 20;
        } else {
            segmentKind = "adjacent";
            const goingDown = src.groupIdx < dst.groupIdx;
            const gapIdx = Math.min(src.groupIdx, dst.groupIdx);
            const gap = gapRanges.find((g) => g.idx === gapIdx);
            const laneNum = gapLaneTracker.get(gapIdx) || 0;
            gapLaneTracker.set(gapIdx, laneNum + 1);
            const totalLanes = Math.max(1, adjGapCounts.get(gapIdx) || 1);

            const busY = gap
                ? gap.top + 28 + ((gap.bottom - gap.top - 56) * (laneNum + 0.5)) / totalLanes
                : (src.cy + dst.cy) / 2;

            const sy = goingDown ? src.y + src.h : src.y;
            const dy = goingDown ? dst.y : dst.y + dst.h;

            // If a sibling row sits between `src` and the group border, route around it through a clear corridor!
            const srcGroup = placedGroups[src.groupIdx];
            const dstGroup = placedGroups[dst.groupIdx];
            const srcBlockingRow = goingDown
                ? nodesInGroupRow(src.groupIdx, src.row + 1)
                : nodesInGroupRow(src.groupIdx, src.row - 1);
            const dstBlockingRow = goingDown
                ? nodesInGroupRow(dst.groupIdx, dst.row - 1)
                : nodesInGroupRow(dst.groupIdx, dst.row + 1);

            const startChain: Array<{ x: number; y: number }> = [{ x: sx, y: sy }];
            let exitX = sx;
            if (srcBlockingRow.length > 0) {
                const detourY = goingDown ? sy + 20 : sy - 20;
                exitX = findClearCorridorX(sx, srcBlockingRow, srcGroup);
                startChain.push({ x: sx, y: detourY }, { x: exitX, y: detourY });
            }

            const endChain: Array<{ x: number; y: number }> = [];
            let enterX = dx;
            if (dstBlockingRow.length > 0) {
                const detourY = goingDown ? dy - 20 : dy + 20;
                enterX = findClearCorridorX(dx, dstBlockingRow, dstGroup);
                endChain.push({ x: enterX, y: detourY }, { x: dx, y: detourY });
            }
            endChain.push({ x: dx, y: dy });

            if (Math.abs(exitX - enterX) < 4) {
                pts = [...startChain, ...endChain];
                labelX = exitX;
                labelY = busY;
            } else {
                pts = [...startChain, { x: exitX, y: busY }, { x: enterX, y: busY }, ...endChain];
                const leftSeg = Math.min(exitX, enterX);
                const rightSeg = Math.max(exitX, enterX);
                labelX = (leftSeg + rightSeg) / 2;
                minX = leftSeg;
                maxX = rightSeg;
                labelY = busY;
            }
            if (gap) {
                minY = gap.top + 16;
                maxY = gap.bottom - 16;
            }
        }

        routedEdges.push({
            idx,
            edge,
            d: buildRoundedPath(pts, 10),
            labelX,
            labelY,
            segmentKind,
            minX,
            maxX,
            minY,
            maxY,
        });
    });

    // Obstacle-aware label placement: NEVER overlap another label, any card, actor, or group header!
    const obstacles: RectBox[] = [];
    nodesMap.forEach((n) => {
        obstacles.push({ x: n.x, y: n.y, w: n.w, h: n.h });
    });
    placedGroups.forEach((g) => {
        obstacles.push({ x: g.x, y: g.y, w: g.w, h: 40 });
    });

    const placedLabels: RectBox[] = [];
    const labelRect = (cx: number, cy: number, lw: number, lh: number): RectBox => ({
        x: cx - lw / 2,
        y: cy - lh / 2,
        w: lw,
        h: lh,
    });
    const isFree = (box: RectBox): boolean => {
        if (box.x < 10 || box.x + box.w > totalW - 10 || box.y < 10 || box.y + box.h > totalH - 10) {
            return false;
        }
        if (obstacles.some((ob) => rectsOverlap(box, ob, 8))) return false;
        if (placedLabels.some((pl) => rectsOverlap(box, pl, 8))) return false;
        return true;
    };

    const orderRank: Record<CandidateEdge["segmentKind"], number> = {
        actor: 0,
        intra: 1,
        adjacent: 2,
        bypass: 3,
    };
    const sortedForLabels = [...routedEdges].sort(
        (a, b) => orderRank[a.segmentKind] - orderRank[b.segmentKind] || a.idx - b.idx
    );

    for (const re of sortedForLabels) {
        if (!re.edge.label) continue;
        const lw = estimateLabelWidth(re.edge.label);
        const lh = 22;

        let chosenX = re.labelX;
        let chosenY = re.labelY;

        if (!isFree(labelRect(chosenX, chosenY, lw, lh))) {
            let found = false;

            if (re.segmentKind === "adjacent" && re.minX !== undefined && re.maxX !== undefined) {
                const span = re.maxX - re.minX;
                const steps = Math.max(6, Math.floor(span / 20));
                for (let s = 1; s <= steps && !found; s++) {
                    for (const dir of [1, -1]) {
                        const candX = re.labelX + dir * s * 20;
                        if (candX < re.minX + lw / 3 || candX > re.maxX - lw / 3) continue;
                        if (isFree(labelRect(candX, re.labelY, lw, lh))) {
                            chosenX = candX;
                            chosenY = re.labelY;
                            found = true;
                            break;
                        }
                    }
                }
            }

            if (!found && re.segmentKind === "bypass" && re.minY !== undefined && re.maxY !== undefined) {
                for (let dy = 26; dy <= 340 && !found; dy += 24) {
                    for (const dir of [1, -1]) {
                        const candY = re.labelY + dir * dy;
                        if (candY < re.minY || candY > re.maxY) continue;
                        if (isFree(labelRect(re.labelX, candY, lw, lh))) {
                            chosenX = re.labelX;
                            chosenY = candY;
                            found = true;
                            break;
                        }
                    }
                }
            }

            if (!found) {
                const yOffsets = [0, -26, 26, -52, 52, -78, 78, -104, 104];
                const xOffsets = [0, 32, -32, 64, -64, 96, -96, 130, -130, 165, -165];
                for (const dy of yOffsets) {
                    if (found) break;
                    const cy = re.labelY + dy;
                    if (re.minY !== undefined && re.maxY !== undefined && (cy < re.minY - 8 || cy > re.maxY + 8)) {
                        continue;
                    }
                    for (const dx of xOffsets) {
                        const cx = re.labelX + dx;
                        if (isFree(labelRect(cx, cy, lw, lh))) {
                            chosenX = cx;
                            chosenY = cy;
                            found = true;
                            break;
                        }
                    }
                }
            }
        }

        re.labelX = chosenX;
        re.labelY = chosenY;
        placedLabels.push(labelRect(chosenX, chosenY, lw, lh));
    }

    return {
        width: totalW,
        height: totalH,
        nodes: [...nodesMap.values()],
        groups: placedGroups,
        edges: routedEdges.map(({ idx, edge, d, labelX, labelY }) => ({
            idx,
            edge,
            d,
            labelX,
            labelY,
        })),
    };
}

export default function ArchitectureCanvas({
    graph,
    owner,
    repo,
    defaultBranch,
    isDark,
    searchQuery,
    svgRef,
    onHoverNode,
    shouldIgnoreClick,
}: Props) {
    const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
    const [hoveredEdgeIdx, setHoveredEdgeIdx] = useState<number | null>(null);

    const layout = useMemo(
        () => computeLayout(graph, owner, repo, defaultBranch),
        [graph, owner, repo, defaultBranch]
    );

    const palettes = isDark ? DARK_PALETTES : LIGHT_PALETTES;
    const edgeColor = isDark ? "#52525b" : "#a1a1aa";
    const edgeHighlight = isDark ? "#f4f4f5" : "#18181b";
    const labelBg = isDark ? "#0d0d0f" : "#ffffff";
    const labelText = isDark ? "#a1a1aa" : "#52525b";
    const query = searchQuery.trim().toLowerCase();

    // Compute neighbor set for crisp GitDiagram hover focus
    const activeFocus = useMemo(() => {
        if (hoveredNodeId) {
            const nodeSet = new Set<string>([hoveredNodeId]);
            const edgeSet = new Set<number>();
            layout.edges.forEach((re) => {
                if (re.edge.from === hoveredNodeId || re.edge.to === hoveredNodeId) {
                    edgeSet.add(re.idx);
                    nodeSet.add(re.edge.from);
                    nodeSet.add(re.edge.to);
                }
            });
            return { nodes: nodeSet, edges: edgeSet };
        }
        if (hoveredEdgeIdx !== null) {
            const match = layout.edges.find((re) => re.idx === hoveredEdgeIdx);
            if (match) {
                return {
                    nodes: new Set([match.edge.from, match.edge.to]),
                    edges: new Set([match.idx]),
                };
            }
        }
        return null;
    }, [hoveredNodeId, hoveredEdgeIdx, layout.edges]);

    const searchMatches = useMemo(() => {
        if (!query) return null;
        const matched = new Set<string>();
        layout.nodes.forEach((n) => {
            if (n.isActor) return;
            const hay = `${n.raw?.title || ""} ${n.raw?.path || ""} ${n.fileLabel}`.toLowerCase();
            if (hay.includes(query)) matched.add(n.id);
        });
        return matched;
    }, [query, layout.nodes]);

    return (
        <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width={layout.width}
            height={layout.height}
            style={{
                display: "block",
                maxWidth: "none",
                fontFamily: "var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif",
            }}
        >
            <defs>
                <filter id="gd-card-shadow" x="-20%" y="-20%" width="140%" height="150%">
                    <feDropShadow
                        dx="0"
                        dy={isDark ? 3 : 2}
                        stdDeviation={isDark ? 5 : 4}
                        floodColor={isDark ? "#000000" : "#64748b"}
                        floodOpacity={isDark ? 0.45 : 0.16}
                    />
                </filter>
                <filter id="gd-group-shadow" x="-10%" y="-10%" width="120%" height="125%">
                    <feDropShadow
                        dx="0"
                        dy="4"
                        stdDeviation="8"
                        floodColor={isDark ? "#000000" : "#64748b"}
                        floodOpacity={isDark ? 0.35 : 0.12}
                    />
                </filter>
                <filter id="gd-hover-glow" x="-30%" y="-30%" width="160%" height="170%">
                    <feDropShadow
                        dx="0"
                        dy="6"
                        stdDeviation="9"
                        floodColor={edgeHighlight}
                        floodOpacity={isDark ? 0.55 : 0.32}
                    />
                </filter>

                <marker
                    id="gd-arrow"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                >
                    <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={edgeColor} />
                </marker>
                <marker
                    id="gd-arrow-active"
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                >
                    <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={edgeHighlight} />
                </marker>

                <radialGradient id="gd-actor-grad" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor={isDark ? "#27272a" : "#ffffff"} />
                    <stop offset="100%" stopColor={isDark ? "#18181b" : "#f4f4f5"} />
                </radialGradient>

                {(Object.keys(palettes) as ToneKind[]).map((tone) => (
                    <linearGradient key={tone} id={`gd-card-${tone}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={palettes[tone].cardTop} />
                        <stop offset="100%" stopColor={palettes[tone].cardBottom} />
                    </linearGradient>
                ))}
            </defs>

            {/* Layer 1: Grouped background containers */}
            {layout.groups.map((g) => {
                const pal = palettes[g.tone];
                return (
                    <g key={g.id}>
                        <rect
                            x={g.x}
                            y={g.y}
                            width={g.w}
                            height={g.h}
                            rx={18}
                            fill={pal.groupFill}
                            stroke={pal.groupStroke}
                            strokeWidth={1.25}
                            filter="url(#gd-group-shadow)"
                        />
                        <circle
                            cx={g.x + 18}
                            cy={g.y + 21}
                            r={3}
                            fill={GROUP_INDICATOR_COLORS[g.tone]}
                            opacity={0.75}
                        />
                        <text
                            x={g.x + 28}
                            y={g.y + 25}
                            fill={pal.groupTitle}
                            fontSize={10.5}
                            fontWeight={600}
                            letterSpacing="0.1em"
                        >
                            {g.title}
                        </text>
                    </g>
                );
            })}

            {/* Layer 2: Orthogonal rounded edge paths */}
            {layout.edges.map((re) => {
                const isFocused = activeFocus?.edges.has(re.idx) ?? false;
                return (
                    <g
                        key={`edge-${re.idx}`}
                        style={{
                            opacity: searchMatches && !isFocused ? 0.25 : 1,
                            transition: "opacity 0.16s ease",
                        }}
                    >
                        {/* Invisible wide hit-area for effortless edge hover */}
                        <path
                            d={re.d}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={12}
                            style={{ cursor: "pointer" }}
                            onMouseEnter={() => setHoveredEdgeIdx(re.idx)}
                            onMouseLeave={() => setHoveredEdgeIdx(null)}
                        />
                        <path
                            d={re.d}
                            fill="none"
                            stroke={isFocused ? edgeHighlight : edgeColor}
                            strokeWidth={isFocused ? 2.2 : 1.4}
                            strokeDasharray={re.edge.style === "dashed" ? "5 4" : undefined}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            markerEnd={isFocused ? "url(#gd-arrow-active)" : "url(#gd-arrow)"}
                            style={{ pointerEvents: "none", transition: "stroke 0.16s ease, stroke-width 0.16s ease" }}
                        />
                    </g>
                );
            })}

            {/* Layer 3: Nodes (Actor circle + Elevated 2-line Component cards) */}
            {layout.nodes.map((node) => {
                const isHovered = hoveredNodeId === node.id;
                const isConnected = activeFocus?.nodes.has(node.id) ?? false;
                const isDimmedBySearch = searchMatches !== null && !searchMatches.has(node.id);
                // Keep all nodes at full opacity on hover — only highlight the hovered node & its connections
                const opacity = isDimmedBySearch ? 0.22 : 1;

                if (node.isActor) {
                    return (
                        <g
                            key={node.id}
                            style={{ opacity, transition: "opacity 0.16s ease" }}
                            onMouseEnter={() => setHoveredNodeId(node.id)}
                            onMouseLeave={() => setHoveredNodeId(null)}
                        >
                            <circle
                                cx={node.cx}
                                cy={node.cy}
                                r={node.w / 2}
                                fill="url(#gd-actor-grad)"
                                stroke={isHovered ? edgeHighlight : isDark ? "rgba(255,255,255,0.18)" : "#d4d4d8"}
                                strokeWidth={isHovered ? 2.2 : 1.5}
                                filter={isHovered ? "url(#gd-hover-glow)" : "url(#gd-card-shadow)"}
                            />
                            {node.titleLines.map((line, i) => (
                                <text
                                    key={i}
                                    x={node.cx}
                                    y={
                                        node.cy +
                                        (i - (node.titleLines.length - 1) / 2) * 14 +
                                        4
                                    }
                                    textAnchor="middle"
                                    fill={isDark ? "#f1f5f9" : "#0f172a"}
                                    fontSize={12}
                                    fontWeight={700}
                                >
                                    {line}
                                </text>
                            ))}
                        </g>
                    );
                }

                const pal = palettes[node.tone];
                const chipW = Math.min(node.w - 20, Math.max(54, node.fileLabel.length * 6.5 + 16));
                const chipH = 20;
                const chipX = node.x + 10;
                const chipY = node.y + node.h - chipH - 10;
                const isMatchedSearch = searchMatches?.has(node.id) ?? false;

                return (
                    <g
                        key={node.id}
                        style={{
                            cursor: "pointer",
                            opacity,
                            transition: "opacity 0.16s ease",
                        }}
                        onMouseEnter={() => {
                            setHoveredNodeId(node.id);
                            if (node.raw && node.url) {
                                onHoverNode?.({ ...node.raw, url: node.url, tone: node.tone });
                            }
                        }}
                        onMouseLeave={() => {
                            setHoveredNodeId(null);
                            onHoverNode?.(null);
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (shouldIgnoreClick?.()) return;
                            if (node.url) {
                                window.open(node.url, "_blank", "noopener,noreferrer");
                            }
                        }}
                    >
                        <rect
                            x={node.x}
                            y={node.y}
                            width={node.w}
                            height={node.h}
                            rx={12}
                            fill={`url(#gd-card-${node.tone})`}
                            stroke={isHovered || isMatchedSearch ? pal.hoverStroke : isConnected && activeFocus ? pal.hoverStroke : pal.cardStroke}
                            strokeWidth={isHovered || isMatchedSearch ? 2.2 : 1.25}
                            filter={isHovered || isMatchedSearch ? "url(#gd-hover-glow)" : "url(#gd-card-shadow)"}
                            style={{ transition: "stroke 0.16s ease, stroke-width 0.16s ease" }}
                        />
                        {node.titleLines.map((line, i) => (
                            <text
                                key={i}
                                x={node.x + 14}
                                y={node.y + 23 + i * 17}
                                fill={pal.cardTitle}
                                fontSize={12}
                                fontWeight={650}
                            >
                                {line}
                            </text>
                        ))}
                        {node.fileLabel && (
                            <>
                                <rect
                                    x={chipX}
                                    y={chipY}
                                    width={chipW}
                                    height={chipH}
                                    rx={5}
                                    fill={pal.chipFill}
                                    stroke={pal.chipStroke}
                                    strokeWidth={0.9}
                                />
                                <text
                                    x={chipX + 8}
                                    y={chipY + 13.5}
                                    fill={pal.chipText}
                                    fontSize={10}
                                    fontFamily="var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace"
                                >
                                    {node.fileLabel}
                                </text>
                            </>
                        )}
                    </g>
                );
            })}

            {/* Layer 4: Opaque-backed edge labels (always readable above lines) */}
            {layout.edges.map((re) => {
                if (!re.edge.label) return null;
                const isFocused = activeFocus?.edges.has(re.idx) ?? false;
                const lw = estimateLabelWidth(re.edge.label);
                return (
                    <g
                        key={`lbl-${re.idx}`}
                        style={{
                            opacity: searchMatches && !isFocused ? 0.25 : 1,
                            transition: "opacity 0.16s ease",
                            cursor: "pointer",
                        }}
                        onMouseEnter={() => setHoveredEdgeIdx(re.idx)}
                        onMouseLeave={() => setHoveredEdgeIdx(null)}
                    >
                        <rect
                            x={re.labelX - lw / 2}
                            y={re.labelY - 11}
                            width={lw}
                            height={22}
                            rx={6}
                            fill={labelBg}
                            stroke={isFocused ? edgeHighlight : isDark ? "rgba(113,113,122,0.35)" : "rgba(148,163,184,0.4)"}
                            strokeWidth={isFocused ? 1.25 : 0.75}
                        />
                        <text
                            x={re.labelX}
                            y={re.labelY + 3.5}
                            textAnchor="middle"
                            fill={isFocused ? edgeHighlight : labelText}
                            fontSize={10.5}
                            fontWeight={isFocused ? 600 : 500}
                        >
                            {re.edge.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}
