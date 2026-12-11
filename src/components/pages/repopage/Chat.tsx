import React, { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import MessageWrapper from '@/components/Wrappers/MessageWrapper';
import { ArrowUp, Check, Copy, CornerDownRight, ExternalLink, Share2, Square, Key, ThumbsUp, ThumbsDown, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import QuickActions from '@/components/pages/repopage/QuickActions';
import CodeBlock from '@/components/pages/repopage/CodeBlock';
import { Textarea } from '@/components/ui/textarea';
import { AnimatedShinyText } from '@/components/magicui/animated-shiny-text';
import siteConfig from '@/config/siteConfig';
import Warning from './Warning';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import ApiKeyModal from '@/components/common/ApiKeyModal';
import { getStoredApiKey, API_KEY_EVENT } from '@/lib/apiKey';
import { getStoredChat, saveStoredChat, clearStoredChat, getOrCreateAnonymousUserId } from '@/lib/repoStorage';
import { ThinkingOrb } from 'thinking-orbs';
import { VoiceBeam } from 'voice-glow';

const CODE_FILE_EXTENSIONS = new Set([
    'py', 'ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'json', 'md', 'mdx',
    'css', 'scss', 'sass', 'html', 'xml', 'yml', 'yaml', 'toml', 'ini',
    'sql', 'sh', 'bash', 'zsh', 'ps1', 'bat', 'env', 'txt', 'lock',
    'go', 'rs', 'java', 'kt', 'swift', 'rb', 'php', 'c', 'cpp', 'h', 'hpp',
    'cs', 'vue', 'svelte', 'astro', 'prisma', 'graphql', 'gql', 'proto',
]);

const ROOT_FILENAMES = new Set([
    'dockerfile', 'makefile', 'procfile', '.gitignore', '.gitattributes',
    '.env', '.env.example', '.env.local', '.prettierrc', '.eslintrc',
]);

function getRepoFileUrl(repoUrl: string, rawText: string): string | null {
    const trimmed = rawText.trim();
    if (!trimmed || /\s/.test(trimmed) || trimmed.includes('://') || /[(){}[\]=<>]/.test(trimmed)) {
        return null;
    }

    // Parse optional line suffix like :42, :10-20, #L42, #L10-L20
    let filePart = trimmed;
    let lineHash = '';
    const colonLineMatch = trimmed.match(/^(.*?):(\d+)(?:-(\d+))?$/);
    const hashLineMatch = trimmed.match(/^(.*?)#L(\d+)(?:-L?(\d+))?$/i);
    if (colonLineMatch) {
        filePart = colonLineMatch[1];
        lineHash = colonLineMatch[3] ? `#L${colonLineMatch[2]}-L${colonLineMatch[3]}` : `#L${colonLineMatch[2]}`;
    } else if (hashLineMatch) {
        filePart = hashLineMatch[1];
        lineHash = hashLineMatch[3] ? `#L${hashLineMatch[2]}-L${hashLineMatch[3]}` : `#L${hashLineMatch[2]}`;
    }

    const cleanPath = filePart.replace(/^\.?\//, '');
    if (!cleanPath || cleanPath.startsWith('@/')) {
        return null;
    }

    const hasSlash = cleanPath.includes('/');
    const baseName = cleanPath.split('/').pop()?.toLowerCase() || '';
    const extMatch = baseName.match(/\.([a-z0-9]{1,10})$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';

    const isKnownRoot = ROOT_FILENAMES.has(baseName);
    const isCodeExt = CODE_FILE_EXTENSIONS.has(ext);
    if (!isKnownRoot && !isCodeExt) {
        return null;
    }

    // Extract owner/repo from GitHub URL
    const repoMatch = repoUrl.match(/github\.com\/([^/]+)\/([^/?#]+)/i);
    if (!repoMatch) {
        return null;
    }
    const owner = repoMatch[1];
    const repo = repoMatch[2].replace(/\.git$/i, '');

    if (hasSlash || isKnownRoot || baseName === 'readme.md' || baseName === 'package.json') {
        return `https://github.com/${owner}/${repo}/blob/HEAD/${cleanPath}${lineHash}`;
    }

    // Bare filename without directory path -> search in repo so nested files resolve
    return `https://github.com/${owner}/${repo}/search?q=path%3A${encodeURIComponent(cleanPath)}`;
}

// Define the message structure
type Message = {
    id: number;
    sender: 'human' | 'ai';
    text: string;
    traceId?: string;
    observationId?: string;
    feedback?: 'up' | 'down';
    followups?: string[];
};
type ChatInterfaceProps = {
    url: string;
    sessionId?: string;
};

const Chat: React.FC<ChatInterfaceProps> = ({ url, sessionId: initialSessionId }) => {

    const [activeSessionId, setActiveSessionId] = useState<string | undefined>(initialSessionId);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('chat');
    const chatContainerRef = useRef<HTMLDivElement | null>(null);
    const [scrollTrigger, setScrollTrigger] = useState<'top' | 'bottom' | null>(null);
    const [showScrollToBottom, setShowScrollToBottom] = useState(false);
    const [streamingMessageId, setStreamingMessageId] = useState<number | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
    const [hasApiKey, setHasApiKey] = useState(false);
    const [hydratedUrl, setHydratedUrl] = useState<string | null>(null);

    // Hydrate chat history from localStorage when repository URL loads/changes
    useEffect(() => {
        const stored = getStoredChat(url);
        if (stored && stored.messages.length > 0) {
            setMessages(stored.messages);
            if (stored.sessionId) {
                setActiveSessionId((prev) => prev || stored.sessionId);
            }
        } else {
            setMessages([]);
        }
        setHydratedUrl(url);
    }, [url]);

    // Persist chat history to localStorage after hydration when not actively streaming
    useEffect(() => {
        if (hydratedUrl !== url || isLoading || messages.length === 0) return;
        saveStoredChat(url, messages, activeSessionId);
    }, [url, hydratedUrl, messages, activeSessionId, isLoading]);

    const handleClearChat = () => {
        if (isLoading) return;
        clearStoredChat(url);
        setMessages([]);
        toast.success('Chat history cleared');
    };

    useEffect(() => {
        if (initialSessionId) {
            setActiveSessionId(initialSessionId);
        }
    }, [initialSessionId]);

    useEffect(() => {
        const updateKey = () => {
            setHasApiKey(Boolean(getStoredApiKey()));
        };
        updateKey();
        window.addEventListener(API_KEY_EVENT, updateKey);
        return () => window.removeEventListener(API_KEY_EVENT, updateKey);
    }, []);

    const stopStreaming = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
    };

    // Scroll to bottom of chat
    const scrollToBottom = () => {
        const el = chatContainerRef.current;
        if (el) {
            el.scrollTo({
                top: el.scrollHeight,
            });
        }
    };

    // Scroll to bottom of chat Smoothly
    const scrollToBottomSmooth = () => {
        const el = chatContainerRef.current;
        if (el) {
            el.scrollTo({
                top: el.scrollHeight,
                behavior: 'smooth',
            });
        }
    };

    // Scroll on new messages
    useEffect(() => {
        if (scrollTrigger === 'bottom') {
            scrollToBottomSmooth()
        } else if (scrollTrigger === 'top') {
            scrollToTop()
        }
        // Reset scroll trigger after action
        setScrollTrigger(null)
    }, [messages, scrollTrigger])

    // Scroll to top of chat
    const scrollToTop = () => {
        const el = chatContainerRef.current;
        if (el) {
            el.scrollTo({ top: 0 });
        }
    };

    // Scroll when switching back to the chat tab
    useEffect(() => {
        if (activeTab === 'chat') {
            setTimeout(() => {
                scrollToBottom();
            }, 0);
        }
    }, [activeTab]);


    useEffect(() => {
        const container = chatContainerRef.current;
        if (!container) return;

        const handleScroll = () => {
            const threshold = 120;
            const isAtBottom =
                container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
            setShowScrollToBottom(!isAtBottom);
        };

        container.addEventListener("scroll", handleScroll);
        return () => container.removeEventListener("scroll", handleScroll);
    }, [messages]);


    const sendMessage = async (
        messageText: string,
        queryType: 'custom_query' | 'quick_action' | 'followup' = 'custom_query'
    ) => {
        if (!messageText.trim() || isLoading) return;

        const userMessage: Message = {
            id: Date.now(),
            sender: 'human',
            text: messageText,
        };

        setScrollTrigger('bottom'); // Scroll after user message
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        // Create placeholder AI message for streaming
        const aiMessageId = Date.now() + 1;
        const aiMessage: Message = {
            id: aiMessageId,
            sender: 'ai',
            text: '',
        };
        setMessages((prev) => [...prev, aiMessage]);
        setStreamingMessageId(aiMessageId);

        try {
            const chatHistory = messages.map((msg) =>
                msg.sender === 'human' ? { human: msg.text } : { ai: msg.text }
            );

            const controller = new AbortController();
            abortControllerRef.current = controller;

            const customApiKey = getStoredApiKey();

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(customApiKey ? { 'x-custom-api-key': customApiKey } : {}),
                },
                body: JSON.stringify({
                    message: userMessage.text,
                    chat_history: chatHistory,
                    session_id: activeSessionId || initialSessionId || undefined,
                    user_id: getOrCreateAnonymousUserId() || undefined,
                    query_type: queryType,
                    custom_api_key: customApiKey || undefined,
                }),
                credentials: 'include',
                signal: controller.signal,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                if (response.status === 429 || errorData.isRateLimit) {
                    setApiKeyModalOpen(true);
                }
                throw new Error(errorData.message || 'Failed to send message');
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) {
                throw new Error('No response body');
            }

            let accumulatedText = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        let data: any = null;
                        try {
                            data = JSON.parse(line.slice(6));
                        } catch (parseError) {
                            if (line.trim() && !line.includes('session_id')) {
                                console.warn('Failed to parse SSE data:', line);
                            }
                            continue;
                        }

                        if (data) {
                            if (data.session_id) {
                                setActiveSessionId(data.session_id);
                            }

                            if (data.error) {
                                if (data.error.includes('API Key') || data.error.includes('Quota') || data.error.includes('No API Key Provided')) {
                                    setApiKeyModalOpen(true);
                                }
                                throw new Error(data.error);
                            }

                            if (data.token) {
                                accumulatedText += data.token;
                                // Update the AI message with accumulated text
                                setMessages((prev) =>
                                    prev.map((msg) =>
                                        msg.id === aiMessageId
                                            ? { ...msg, text: accumulatedText }
                                            : msg
                                    )
                                );
                            }

                            if (data.trace_id || data.observation_id || Array.isArray(data.followups)) {
                                setMessages((prev) =>
                                    prev.map((msg) =>
                                        msg.id === aiMessageId ? {
                                            ...msg,
                                            traceId: data.trace_id || msg.traceId,
                                            observationId: data.observation_id || msg.observationId,
                                            followups: Array.isArray(data.followups) && data.followups.length > 0
                                                ? data.followups
                                                : msg.followups,
                                        } : msg
                                    )
                                );
                            }

                            if (data.done) {
                                break;
                            }
                        }
                    }
                }
            }
        } catch (error) {
            // If user clicked stop, AbortError is expected — don't show an error message
            if (error instanceof Error && error.name === 'AbortError') {
                // Keep whatever text was streamed so far
            } else {
                console.error('Error sending message:', error);
                const errorText = error instanceof Error ? error.message : 'Sorry, I encountered an error. Please try again.';
                setMessages((prev) =>
                    prev.map((msg) =>
                        msg.id === aiMessageId
                            ? { ...msg, text: errorText }
                            : msg
                    )
                );
            }
        } finally {
            abortControllerRef.current = null;
            setIsLoading(false);
            setStreamingMessageId(null);
        }
    };

    const handleSendMessage = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        await sendMessage(input);
    };

    const [copiedId, setCopiedId] = useState<number | null>(null);
    const handleCopy = async (id: number, value: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 2000); // Reset after 2s
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const handleShare = async (text: string) => {
        try {
            if (navigator.share) {
                await navigator.share({
                    title: 'AI Code Response',
                    text: text,
                });
            } else {
                // Fallback: copy to clipboard directly
                await navigator.clipboard.writeText(text).catch(() => { });
            }
        } catch (err) {
            // User cancelled share or error
            if ((err as Error).name !== 'AbortError') {
                console.error('Failed to share:', err);
            }
        }
    };

    const handleFeedback = async (messageId: number, traceId?: string, value: number = 1, observationId?: string) => {
        setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, feedback: value === 1 ? 'up' : 'down' } : m))
        );
        toast.success(value === 1 ? 'Thanks for the positive feedback!' : 'Feedback recorded. We will improve!');

        if (traceId) {
            try {
                await fetch('/api/feedback', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        trace_id: traceId,
                        observation_id: observationId,
                        value,
                    }),
                });
            } catch (err) {
                console.warn('Failed to submit feedback telemetry:', err);
            }
        }
    };

    const meter = useRef(0.25);

    useEffect(() => {
        let animId: number;
        let target = 0.35;
        let lastTime = performance.now();
        let nextBurstTime = lastTime + 500;

        const animate = (time: number) => {
            // Trigger random voice-like energy bursts at variable intervals
            if (time >= nextBurstTime) {
                const isSpike = Math.random() < 0.35;
                target = isSpike
                    ? 0.55 + Math.random() * 0.4   // Dynamic voice bursts (0.55 - 0.95)
                    : 0.15 + Math.random() * 0.3;  // Gentle ambient presence (0.15 - 0.45)

                nextBurstTime = time + 300 + Math.random() * 800;
            }

            const dt = Math.min((time - lastTime) / 1000, 0.1);
            lastTime = time;

            // Organic subtle oscillation
            const oscillation = Math.sin(time * 0.0035) * 0.05 + Math.cos(time * 0.008) * 0.03;
            const currentTarget = Math.max(0.05, Math.min(1, target + oscillation));

            // Fast rise (attack) and gentle fall (release)
            const speed = currentTarget > meter.current ? 7.0 : 3.0;
            meter.current += (currentTarget - meter.current) * Math.min(1, dt * speed);
            meter.current = Math.max(0, Math.min(1, meter.current));

            animId = requestAnimationFrame(animate);
        };

        animId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animId);
    }, []);

    return (
        <div className='relative w-full h-full max-w-4xl mx-auto px-2'>

            {isLoading && messages.length === 2 && (
                <div className="fixed top-0 right-0 w-full md:w-[calc(100%_-_254px)] pointer-events-none -z-10 overflow-hidden rotate-180">
                    <VoiceBeam
                        type="mobile"
                        colorVariant="colorful"
                        theme="auto"
                        level={() => meter.current}
                        scale={1.6}
                        reach={1.8}
                        spread={2.2}
                        bend={50}
                        glowSize={1.4}
                        bloomHeight={1.4}
                        flow={45}
                        strength={0.9}
                        className="w-full rounded-none!"
                    >
                        <div className="w-full h-[400px] md:h-[550px]" />
                    </VoiceBeam>
                </div>
            )}

            <div ref={chatContainerRef} className="h-full pt-28 pb-56 max-h-dvh overflow-y-auto md:px-2">
                {messages.length === 0 ? (
                    <div className="text-center text-gray-500 dark:text-gray-400 my-8">
                        <p>Ask questions about the repository.</p>
                        <p className="mt-2 text-sm">
                            Try: &quot;What&apos;s the main functionality of this repo?&quot; or &quot;How is the code organized?&quot;
                        </p>
                    </div>
                ) : (
                    <AnimatePresence mode="popLayout">
                        {messages.map((message, index) => (
                            <motion.div
                                key={message.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                                layout
                                className={`flex ${message.sender === 'human' ? 'justify-end pb-8' : 'justify-start pb-4'} group`}
                            >
                                <div className={`rounded-xl py-2 ${message.sender === 'human' ? 'bg-accent rounded-full max-w-[60%] ' : 'max-w-[90%] '}`}>
                                    {message.sender === 'ai' ? (
                                        <>
                                            <MessageWrapper>
                                                <motion.div
                                                    className={`AI-message text-sm md:text-base`}
                                                    layout="position"
                                                    transition={{ duration: 0.15, ease: "easeOut" }}
                                                >
                                                    <div className='AI-message text-sm md:text-base space-y-6'>
                                                        <ReactMarkdown
                                                            remarkPlugins={[remarkMath]}
                                                            rehypePlugins={[rehypeKatex]}
                                                            components={{
                                                                code({ node, className, children, ...props }) {
                                                                    const match = /language-(\w+)/.exec(className || "");
                                                                    if (match) {
                                                                        return (
                                                                            <CodeBlock
                                                                                language={match[1]}
                                                                                value={String(children).trim()}
                                                                            />
                                                                        );
                                                                    }
                                                                    const textValue = String(children);
                                                                    const fileUrl = getRepoFileUrl(url, textValue);
                                                                    if (fileUrl) {
                                                                        return (
                                                                            <a
                                                                                href={fileUrl}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                title={`Open ${textValue.trim()} in new tab`}
                                                                                className="inline-flex items-center gap-1 bg-muted hover:bg-accent text-primary hover:underline rounded-md px-[0.35rem] py-[0.1rem] transition-colors cursor-pointer"
                                                                            >
                                                                                <code className={className} {...props}>
                                                                                    {children}
                                                                                </code>
                                                                                <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                                                                            </a>
                                                                        );
                                                                    }
                                                                    return (
                                                                        <code className={`bg-muted relative rounded-md px-[0.3rem] py-[0.1rem] ${className}`} {...props}>
                                                                            {children}
                                                                        </code>
                                                                    );
                                                                },
                                                                a: ({ node, ...props }) => (
                                                                    <Tooltip>
                                                                        <TooltipTrigger> <a
                                                                            className="hover:underline"
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            {...props}
                                                                        /></TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p>Open Link</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                ),
                                                            }}
                                                        >
                                                            {message.text}
                                                        </ReactMarkdown>
                                                    </div>
                                                    {/* {streamingMessageId === message.id && (
                                                        <motion.span
                                                            className="inline-block w-2 h-4 ml-1 bg-foreground/70 rounded-sm"
                                                            animate={{ opacity: [1, 0, 1] }}
                                                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                        />
                                                    )} */}
                                                    {streamingMessageId !== message.id && message.text && (
                                                        <div className='flex items-center gap-1 mt-2 text-muted-foreground'>
                                                            <button
                                                                className='hover:bg-accent rounded-lg p-1.5 cursor-pointer hover:text-foreground transition-colors'
                                                                title="Copy message"
                                                                onClick={() => handleCopy(message.id, message.text)}
                                                            >
                                                                {copiedId === message.id ? <Check size={15} /> : <Copy size={15} />}
                                                            </button>
                                                            <button
                                                                className='hover:bg-accent rounded-lg p-1.5 cursor-pointer hover:text-foreground transition-colors'
                                                                title="Share response"
                                                                onClick={() => handleShare(message.text)}
                                                            >
                                                                <Share2 size={15} />
                                                            </button>
                                                            <button
                                                                className={`hover:bg-accent rounded-lg p-1.5 cursor-pointer transition-colors ${message.feedback === 'up' ? 'text-green-500 hover:text-green-600' : 'hover:text-foreground'}`}
                                                                title="Helpful response"
                                                                onClick={() => handleFeedback(message.id, message.traceId, 1, message.observationId)}
                                                            >
                                                                <ThumbsUp size={15} />
                                                            </button>
                                                            <button
                                                                className={`hover:bg-accent rounded-lg p-1.5 cursor-pointer transition-colors ${message.feedback === 'down' ? 'text-red-500 hover:text-red-600' : 'hover:text-foreground'}`}
                                                                title="Needs improvement"
                                                                onClick={() => handleFeedback(message.id, message.traceId, -1, message.observationId)}
                                                            >
                                                                <ThumbsDown size={15} />
                                                            </button>
                                                        </div>
                                                    )}
                                                    {streamingMessageId !== message.id &&
                                                        index === messages.length - 1 &&
                                                        message.followups &&
                                                        message.followups.length > 0 && (
                                                            <div className="flex flex-wrap gap-2 mt-3">
                                                                {message.followups.map((followup, fIdx) => (
                                                                    <button
                                                                        key={fIdx}
                                                                        type="button"
                                                                        disabled={isLoading}
                                                                        onClick={() => sendMessage(followup, 'followup')}
                                                                        className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground hover:border-border transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-left"
                                                                    >
                                                                        <CornerDownRight className="w-3 h-3 shrink-0 opacity-70" />
                                                                        <span>{followup}</span>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                </motion.div>
                                            </MessageWrapper>
                                        </>

                                    ) : (
                                        <div className='relative'>
                                            <MessageWrapper>
                                                <p className='px-3'>{message.text}</p>
                                            </MessageWrapper>
                                            <div className='hidden group-hover:flex items-center gap-1 mt-4 absolute right-0'>
                                                <button
                                                    className='hover:bg-accent rounded-lg p-1.5 cursor-pointer'
                                                    onClick={() => handleCopy(message.id, message.text)}
                                                >
                                                    {copiedId === message.id ? <Check size={12} /> : <Copy size={12} />}
                                                </button>
                                                <button
                                                    className='hover:bg-accent rounded-lg p-1.5 cursor-pointer'
                                                    onClick={() => handleShare(message.text)}
                                                >
                                                    <Share2 size={12} />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
                {
                    isLoading && messages[messages.length - 1]?.text === '' && (
                        <div className='flex w-fit gap-2 items-center'>
                            <ThinkingOrb state="listening" size={32} />
                            <AnimatedShinyText>Thinking...</AnimatedShinyText>
                        </div>
                    )
                }
            </div>

            <div className='absolute bg-background/50 backdrop-blur-sm z-10 bottom-0 pb-2 left-1/2 translate-x-[-50%] w-full max-w-4xl rounded-t-3xl'>
                {
                    showScrollToBottom && (
                        <MessageWrapper>
                            <div className="absolute left-1/2 translate-x-[-50%] -top-16 z-50">
                                <Button
                                    size="sm"
                                    className="rounded-full shadow-lg hover:bg-primary/90 transition-all duration-500 cursor-pointer"
                                    onClick={() => {
                                        scrollToBottomSmooth();
                                    }}
                                >
                                    ↓
                                </Button>
                            </div>
                        </MessageWrapper>
                    )
                }

                {messages.length == 0 && (
                    <Warning />
                )}

                <form onSubmit={handleSendMessage} className='relative'>
                    <Textarea
                        value={input}
                        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
                        onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                if (input.trim() && !isLoading) {
                                    sendMessage(input);
                                }
                            }
                        }}
                        placeholder="Ask about the repository..."
                        className='w-full min-h-10 h-full max-h-40 bg-white/30 dark:bg-[#2f2f2f]/30 border shadow-md rounded-3xl px-6 py-4 !text-base pr-12 resize-none'
                        // disabled={isLoading}
                        maxLength={500}
                    />
                    <Button
                        type={isLoading ? 'button' : 'submit'}
                        className="w-fit absolute bottom-14 right-2 rounded-full cursor-pointer"
                        disabled={!isLoading && input.length <= 1}
                        onClick={isLoading ? stopStreaming : undefined}
                    >
                        {isLoading ? (<Square fill='currentColor' size={16} />) : (<ArrowUp size={16} />)}
                    </Button>
                    <QuickActions sendMessage={sendMessage} isLoading={isLoading} />

                </form>

                <div className="flex flex-wrap items-center justify-center md:justify-between gap-2 text-xs text-muted-foreground px-4 py-1">
                    <span>{siteConfig.siteName} can make mistakes. Check important info.</span>
                    <div className="flex items-center gap-4">
                        {messages.length > 0 && !isLoading && (
                            <button
                                type="button"
                                onClick={handleClearChat}
                                className="inline-flex items-center gap-1 hover:text-destructive transition-colors cursor-pointer font-medium"
                                title="Clear saved chat history for this repository"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Clear Chat</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setApiKeyModalOpen(true)}
                            className="hidden md:inline-flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer font-medium"
                            title={hasApiKey ? 'Custom Gemini API Key Active (Rate limits bypassed)' : 'Use your own Gemini API Key to bypass limits'}
                        >
                            <Key className="w-3.5 h-3.5 text-primary" />
                            <span>{hasApiKey ? 'Custom Key Active' : 'Use Own API Key'}</span>
                            {hasApiKey && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                        </button>
                    </div>
                </div>

            </div>

            <ApiKeyModal open={apiKeyModalOpen} onOpenChange={setApiKeyModalOpen} />
        </div >
    );
};

export default Chat;