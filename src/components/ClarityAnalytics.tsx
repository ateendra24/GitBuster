'use client';

import { useEffect } from 'react';
import clarity from '@microsoft/clarity';

interface ClarityAnalyticsProps {
    projectId: string;
}

export default function ClarityAnalytics({ projectId }: ClarityAnalyticsProps) {
    useEffect(() => {
        if (projectId) {
            clarity.init(projectId);
        }
    }, [projectId]);

    return null;
}
