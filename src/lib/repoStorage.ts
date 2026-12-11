export const SAVED_REPOS_STORAGE_KEY = 'gitbuster_saved_repos';
export const CHAT_STORAGE_PREFIX = 'gitbuster_chat_';
export const ANON_USER_ID_KEY = 'gitbuster_anon_user_id';
export const REPO_STORAGE_EVENT = 'gitbuster-repo-storage-changed';

export function getOrCreateAnonymousUserId(): string {
    if (typeof window === 'undefined') return '';
    try {
        let userId = localStorage.getItem(ANON_USER_ID_KEY);
        if (!userId) {
            userId =
                typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                    ? `anon-${crypto.randomUUID()}`
                    : `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
            localStorage.setItem(ANON_USER_ID_KEY, userId);
        }
        return userId;
    } catch {
        return '';
    }
}

const MAX_RECENT_UNBOOKMARKED = 10;
const MAX_STORED_MESSAGES = 50;

export type StoredMessage = {
    id: number;
    sender: 'human' | 'ai';
    text: string;
    traceId?: string;
    observationId?: string;
    feedback?: 'up' | 'down';
    followups?: string[];
};

export type StoredChat = {
    sessionId?: string;
    updatedAt: number;
    messages: StoredMessage[];
};

export type SavedRepo = {
    username: string;
    repo: string;
    url: string;
    bookmarked: boolean;
    lastVisitedAt: number;
};

function normalizeRepoKey(repoUrl: string): string {
    const match = repoUrl.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
    if (match) {
        const owner = match[1].toLowerCase();
        const repo = match[2].replace(/\.git$/i, '').toLowerCase();
        return `${CHAT_STORAGE_PREFIX}${owner}_${repo}`;
    }
    return `${CHAT_STORAGE_PREFIX}${encodeURIComponent(repoUrl.toLowerCase())}`;
}

export function getStoredChat(repoUrl: string): StoredChat | null {
    if (typeof window === 'undefined' || !repoUrl) return null;
    try {
        const raw = localStorage.getItem(normalizeRepoKey(repoUrl));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as StoredChat;
        if (!parsed || !Array.isArray(parsed.messages)) return null;
        return parsed;
    } catch {
        return null;
    }
}

export function saveStoredChat(
    repoUrl: string,
    messages: StoredMessage[],
    sessionId?: string
): void {
    if (typeof window === 'undefined' || !repoUrl) return;
    try {
        const validMessages = messages
            .filter((m) => m.text && m.text.trim().length > 0)
            .slice(-MAX_STORED_MESSAGES);

        if (validMessages.length === 0) {
            return;
        }

        const payload: StoredChat = {
            sessionId,
            updatedAt: Date.now(),
            messages: validMessages,
        };
        localStorage.setItem(normalizeRepoKey(repoUrl), JSON.stringify(payload));
    } catch (e) {
        console.error('Failed to save chat history in localStorage:', e);
    }
}

export function saveStoredSessionId(repoUrl: string, sessionId: string): void {
    if (typeof window === 'undefined' || !repoUrl || !sessionId) return;
    try {
        const existing = getStoredChat(repoUrl);
        const payload: StoredChat = {
            sessionId,
            updatedAt: existing?.updatedAt ?? Date.now(),
            messages: existing?.messages ?? [],
        };
        localStorage.setItem(normalizeRepoKey(repoUrl), JSON.stringify(payload));
    } catch (e) {
        console.error('Failed to save sessionId in localStorage:', e);
    }
}

export function clearStoredChat(repoUrl: string): void {
    if (typeof window === 'undefined' || !repoUrl) return;
    try {
        localStorage.removeItem(normalizeRepoKey(repoUrl));
    } catch (e) {
        console.error('Failed to clear chat history in localStorage:', e);
    }
}

export function getSavedRepos(): SavedRepo[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(SAVED_REPOS_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.sort((a: SavedRepo, b: SavedRepo) => {
            if (a.bookmarked !== b.bookmarked) return a.bookmarked ? -1 : 1;
            return b.lastVisitedAt - a.lastVisitedAt;
        });
    } catch {
        return [];
    }
}

function writeSavedRepos(repos: SavedRepo[]): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(SAVED_REPOS_STORAGE_KEY, JSON.stringify(repos));
        window.dispatchEvent(new CustomEvent(REPO_STORAGE_EVENT, { detail: repos }));
    } catch (e) {
        console.error('Failed to save repos in localStorage:', e);
    }
}

export function recordRecentRepo(username: string, repo: string): void {
    if (typeof window === 'undefined' || !username || !repo) return;
    const repos = getSavedRepos();
    const key = `${username.toLowerCase()}/${repo.toLowerCase()}`;
    const existing = repos.find(
        (r) => `${r.username.toLowerCase()}/${r.repo.toLowerCase()}` === key
    );

    const updated: SavedRepo = {
        username,
        repo,
        url: `https://github.com/${username}/${repo}`,
        bookmarked: existing?.bookmarked ?? false,
        lastVisitedAt: Date.now(),
    };

    const filtered = repos.filter(
        (r) => `${r.username.toLowerCase()}/${r.repo.toLowerCase()}` !== key
    );
    const merged = [updated, ...filtered];

    const bookmarked = merged.filter((r) => r.bookmarked);
    const recent = merged.filter((r) => !r.bookmarked).slice(0, MAX_RECENT_UNBOOKMARKED);
    writeSavedRepos([...bookmarked, ...recent]);
}

export function toggleRepoBookmark(username: string, repo: string): boolean {
    if (typeof window === 'undefined' || !username || !repo) return false;
    const repos = getSavedRepos();
    const key = `${username.toLowerCase()}/${repo.toLowerCase()}`;
    const existing = repos.find(
        (r) => `${r.username.toLowerCase()}/${r.repo.toLowerCase()}` === key
    );

    const nextState = !(existing?.bookmarked ?? false);
    const updated: SavedRepo = {
        username,
        repo,
        url: `https://github.com/${username}/${repo}`,
        bookmarked: nextState,
        lastVisitedAt: existing?.lastVisitedAt ?? Date.now(),
    };

    const filtered = repos.filter(
        (r) => `${r.username.toLowerCase()}/${r.repo.toLowerCase()}` !== key
    );
    writeSavedRepos([updated, ...filtered]);
    return nextState;
}

export function isRepoBookmarked(username: string, repo: string): boolean {
    if (typeof window === 'undefined' || !username || !repo) return false;
    const key = `${username.toLowerCase()}/${repo.toLowerCase()}`;
    return getSavedRepos().some(
        (r) => `${r.username.toLowerCase()}/${r.repo.toLowerCase()}` === key && r.bookmarked
    );
}
