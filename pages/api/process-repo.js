import axios from 'axios'
import { Redis } from '@upstash/redis'

// Initialize Upstash Redis client
const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

const MAX_REQUESTS = process.env.REPOPROCESS_MAX_REQUESTS // Max allowed per IP per day
const WINDOW_SECONDS = 60 * 60 * 24 // 24 hours

function normalizeRepoUrl(url) {
    if (!url || typeof url !== 'string') return ''
    return url.trim().replace(/\/+$/, '').replace(/\.git$/i, '').toLowerCase()
}

function getCookieValue(cookieHeader, name) {
    if (!cookieHeader || typeof cookieHeader !== 'string') return null
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
    return match ? decodeURIComponent(match[1]) : null
}

export const config = {
    maxDuration: 60,
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' })
    }

    const customApiKey = req.headers['x-custom-api-key'] || req.body?.custom_api_key
    let hasActiveRepoSession = false

    const sessionId =
        getCookieValue(req.headers.cookie, 'github_chat_session') ||
        (typeof req.body?.session_id === 'string' ? req.body.session_id.trim() : null)
    const requestedUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : ''
    if (sessionId && requestedUrl) {
        try {
            const statusParams = new URLSearchParams({
                url: requestedUrl,
                session_id: sessionId,
            })
            const statusRes = await fetch(
                `${process.env.BACKEND_URL}/session-status?${statusParams.toString()}`,
                {
                    method: 'GET',
                    headers: {
                        Cookie: req.headers.cookie || '',
                    },
                }
            )
            if (statusRes.ok) {
                const statusData = await statusRes.json()
                hasActiveRepoSession = Boolean(statusData?.active)
            }
        } catch (err) {
            console.error('[Backend Session Status Check Error]', err)
        }
    }

    // Only apply rate limit if no custom API key and no active session for this repo
    if (
        !hasActiveRepoSession &&
        (!customApiKey || (typeof customApiKey === 'string' && !customApiKey.trim()))
    ) {
        const ip =
            req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.socket?.remoteAddress ||
            'unknown'

        const key = `ratelimit:${ip}`

        try {
            const current = await redis.get(key)
            const count = current ? parseInt(current) : 0

            if (count >= MAX_REQUESTS) {
                return res.status(429).json({ 
                    message: `You can only process ${MAX_REQUESTS} repos per day. Add your own Gemini API key to bypass this limit!`,
                    isRateLimit: true,
                })
            }

            await redis.incr(key)
            if (count === 0) {
                await redis.expire(key, WINDOW_SECONDS)
            }
        } catch (err) {
            console.error('[Upstash Redis Error]', err)
            // Optionally allow request if Redis fails
        }
    }

    const isStream = req.query.stream === 'true'

    if (isStream) {
        try {
            res.setHeader('Content-Type', 'text/event-stream')
            res.setHeader('Cache-Control', 'no-cache, no-transform')
            res.setHeader('Connection', 'keep-alive')
            res.setHeader('X-Accel-Buffering', 'no')

            const backendRes = await fetch(
                `${process.env.BACKEND_URL}/process-repo/stream`,
                {
                    method: 'POST',
                    headers: {
                        Cookie: req.headers.cookie || '',
                        'Content-Type': 'application/json',
                        Accept: 'text/event-stream',
                    },
                    body: JSON.stringify(req.body),
                }
            )

            if (!backendRes.ok) {
                const errorData = await backendRes.json().catch(() => ({}))
                return res.status(backendRes.status).json({
                    message: 'Error processing repository',
                    detail: errorData.detail || 'Unknown error',
                })
            }

            const setCookie = backendRes.headers.get('set-cookie')
            if (setCookie) {
                res.setHeader('Set-Cookie', setCookie)
            }

            if (!backendRes.body) {
                return res.end()
            }

            const reader = backendRes.body.getReader()
            const decoder = new TextDecoder()

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                const chunk = decoder.decode(value, { stream: true })
                res.write(chunk)
                if (res.flush) res.flush()
            }

            return res.end()
        } catch (error) {
            console.error('Error streaming repo processing:', error)
            return res.status(error.response?.status || 500).json({
                message: 'Error processing repository',
                detail: error.response?.data?.detail || error.message,
            })
        }
    }

    try {
        const backendRes = await axios.post(
            `${process.env.BACKEND_URL}/process-repo`,
            req.body,
            {
                withCredentials: true,
                headers: {
                    Cookie: req.headers.cookie || '',
                },
            }
        )

        // ✅ Forward Set-Cookie from backend to browser
        const setCookie = backendRes.headers['set-cookie']
        if (setCookie) {
            res.setHeader('Set-Cookie', setCookie)
        }

        return res.status(backendRes.status).json(backendRes.data)
    } catch (error) {
        console.error('Error processing repo:', error)
        return res.status(error.response?.status || 500).json({
            message: 'Error processing repository',
            detail: error.response?.data?.detail || error.message,
        })
    }
}
