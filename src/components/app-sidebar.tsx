"use client";

import { useEffect, useState } from "react";
import { BookUser, MessagesSquare, Network, Workflow, GitBranch, Bookmark, History } from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { toast } from "sonner";
import {
    getSavedRepos,
    isRepoBookmarked,
    toggleRepoBookmark,
    REPO_STORAGE_EVENT,
    SavedRepo,
} from "@/lib/repoStorage";
import { badgeVariants } from "./ui/badge";
import { cn } from "@/lib/utils";

// Menu items with unique keys to map to state
const items = [
    { title: "Chat", key: "Chat", icon: MessagesSquare },
    { title: "Diagram", key: "FolderStructure", icon: Network, tag: <span className={cn(badgeVariants(), "px-1.5 py-0.5 text-[10px] leading-none shrink-0")}>New</span> },
    { title: "Details", key: "Details", icon: BookUser },
    { title: "Repo Visualizer", key: "RepoVisualizer", icon: Workflow },
    { title: "Dependencies", key: "DependencyGraph", icon: GitBranch }
];

export function AppSidebar({ setActiveView, activeView, username, repo }: {
    setActiveView: (key: 'Chat' | 'FolderStructure' | 'Details' | 'RepoVisualizer' | 'DependencyGraph') => void;
    activeView: 'Chat' | 'FolderStructure' | 'Details' | 'RepoVisualizer' | 'DependencyGraph';
    username: string;
    repo: string;
}) {
    const { toggleSidebar } = useSidebar();
    const [bookmarked, setBookmarked] = useState(false);
    const [savedRepos, setSavedRepos] = useState<SavedRepo[]>([]);

    useEffect(() => {
        const sync = () => {
            setBookmarked(isRepoBookmarked(username, repo));
            setSavedRepos(
                getSavedRepos().filter(
                    (r) => !(r.username.toLowerCase() === username.toLowerCase() && r.repo.toLowerCase() === repo.toLowerCase())
                )
            );
        };
        sync();
        window.addEventListener(REPO_STORAGE_EVENT, sync);
        return () => window.removeEventListener(REPO_STORAGE_EVENT, sync);
    }, [username, repo]);

    const handleToggleBookmark = () => {
        const next = toggleRepoBookmark(username, repo);
        setBookmarked(next);
        toast.success(next ? `Bookmarked ${username}/${repo}` : `Removed bookmark for ${username}/${repo}`);
    };

    const closeSideBar = () => {
        if (window.innerWidth < 768) {
            toggleSidebar()
        }
    }

    return (
        <Sidebar>
            <SidebarContent >
                <SidebarGroup>
                    <SidebarGroupLabel className="my-1 flex items-center justify-between gap-2 pr-1">
                        <a href={`https://github.com/` + username + "/" + repo} target="_blank" rel="noopener noreferrer" className="hover:underline line-clamp-1">
                            {username + "/" + repo}
                        </a>
                        <button
                            type="button"
                            onClick={handleToggleBookmark}
                            title={bookmarked ? "Remove bookmark" : "Bookmark repository"}
                            className="p-1 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                        >
                            <Bookmark className={`w-4 h-4 ${bookmarked ? "fill-primary text-primary" : ""}`} />
                        </button>
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {items.map((item) => (
                                <SidebarMenuItem onClick={closeSideBar} key={item.key} className={`${item.key === activeView ? "bg-border" : ""} rounded-lg`}>
                                    <SidebarMenuButton asChild className="cursor-pointer hover:bg-border/40 h-10 rounded-lg">
                                        <button
                                            className="flex items-center gap-2"
                                            onClick={() => setActiveView(item.key as 'Chat' | 'FolderStructure' | 'Details' | 'RepoVisualizer' | 'DependencyGraph')}
                                        >
                                            <item.icon />
                                            <span className="truncate">{item.title}</span>
                                            {item.tag}
                                        </button>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                {savedRepos.length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel className="text-xs text-muted-foreground">
                            Saved &amp; Recent
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {savedRepos.slice(0, 6).map((item) => (
                                    <SidebarMenuItem key={`${item.username}/${item.repo}`} onClick={closeSideBar}>
                                        <SidebarMenuButton asChild className="cursor-pointer hover:bg-border/40 rounded-lg">
                                            <Link href={`/${item.username}/${item.repo}`} className="flex items-center gap-2">
                                                {item.bookmarked ? (
                                                    <Bookmark className="w-3.5 h-3.5 fill-primary text-primary shrink-0" />
                                                ) : (
                                                    <History className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                                )}
                                                <span className="truncate text-xs">{item.username}/{item.repo}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}
            </SidebarContent>
            <SidebarFooter>
                <div className="p-2 flex gap-5 text-xs text-muted-foreground">
                    <Link href={"/privacy"} className="hover:underline" target="_blank">Privacy Policy</Link>
                    <Link href={"/faq"} className="hover:underline" target="_blank">FAQs</Link>
                    <Link href={"/cookies"} className="hover:underline" target="_blank">Cookies</Link>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}