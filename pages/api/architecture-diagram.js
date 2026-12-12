export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' })
    }

    const customApiKey = req.headers['x-custom-api-key'] || req.body?.custom_api_key

    try {
        const backendRes = await fetch(`${process.env.BACKEND_URL}/architecture-diagram`, {
            method: 'POST',
            headers: {
                Cookie: req.headers.cookie || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...req.body,
                ...(customApiKey ? { custom_api_key: customApiKey } : {}),
            }),
        })

        const data = await backendRes.json().catch(() => ({}))
        if (!backendRes.ok) {
            return res.status(backendRes.status).json({
                message: data.detail || data.message || 'Failed to generate architecture diagram',
            })
        }

        return res.status(200).json(data)
    } catch (error) {
        console.error('Error generating architecture diagram:', error)
        return res.status(500).json({
            message: error.message || 'Failed to generate architecture diagram',
        })
    }
}
