"use client"

import { ShineBorder } from '@/components/magicui/shine-border';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Bookmark, History, Loader2, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import React, { useEffect, useState } from 'react'
import { getSavedRepos, REPO_STORAGE_EVENT, SavedRepo } from '@/lib/repoStorage';

function InputSection() {
    const [url, setUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [savedRepos, setSavedRepos] = useState<SavedRepo[]>([]);
    const router = useRouter()

    useEffect(() => {
        const sync = () => setSavedRepos(getSavedRepos().slice(0, 6));
        sync();
        window.addEventListener(REPO_STORAGE_EVENT, sync);
        return () => window.removeEventListener(REPO_STORAGE_EVENT, sync);
    }, []);
    let normalizedUrl = url;
    // Remove protocol if present
    normalizedUrl = normalizedUrl.replace(/^(?:https?:\/\/)?/i, '');
    // Remove www. if present
    normalizedUrl = normalizedUrl.replace(/^www\./i, '');
    // Remove domain if it's github.com
    normalizedUrl = normalizedUrl.replace(/^github\.com\//i, '');
    // Remove trailing slash
    normalizedUrl = normalizedUrl.replace(/\/$/, '');

    const parts = normalizedUrl.split('/');
    const username = parts[0] || '';
    const repo = parts[1] || '';

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        setError('');

        if (!url) {
            setError('Please enter a GitHub repository URL');
            return;
        }

        if (!url.includes('github.com')) {
            setError('Please enter a valid GitHub URL');
            return;
        }

        setIsLoading(true);
        router.push(`/${username}/${repo}`)

    };

    return (
        <>
            <Card className="w-full relative max-w-2xl p-0 rounded-full shadow-lg">

                <ShineBorder shineColor={["#9E7AFF", "#FE8BBB"]} borderWidth={2} />

                <CardContent className='p-0 rounded-full bg-background'>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="m-0">
                            <Input
                                id="repo-url"
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://github.com/username/repo"
                                disabled={isLoading}
                                className='rounded-full w-full h-14 text-center focus-visible:ring-0 focus:border-0 border-0 text-sm sm:text-base md:text-lg'
                            />
                        </div>

                        {error && (
                            <p className="absolute text-sm text-red-500 -bottom-10 left-3">{error}</p>
                        )}

                        <Button
                            type="submit"
                            className="w-fit absolute top-[10px] right-2 rounded-full cursor-pointer"
                            disabled={isLoading || !url}
                        >
                            {isLoading ? (
                                <Loader2 className='animate-spin' />
                            ) :
                                (
                                    <Search />
                                )}
                        </Button>
                    </form>


                </CardContent>
            </Card>
            {savedRepos.length > 0 && (
                <div className="w-full max-w-2xl mt-5 flex flex-wrap items-center justify-center gap-2">
                    {savedRepos.map((item) => (
                        <Link
                            key={`${item.username}/${item.repo}`}
                            href={`/${item.username}/${item.repo}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/70 backdrop-blur-sm px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                        >
                            {item.bookmarked ? (
                                <Bookmark className="w-3 h-3 fill-primary text-primary shrink-0" />
                            ) : (
                                <History className="w-3 h-3 shrink-0 opacity-70" />
                            )}
                            <span>{item.username}/{item.repo}</span>
                        </Link>
                    ))}
                </div>
            )}
        </>
    )
}

export default InputSection
