import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';

import { Component } from './subtitles';

const { settings, update } = vi.hoisted(() => ({
    settings: vi.fn(),
    update: vi.fn()
}));

vi.mock('@jellyfin/sdk/lib/utils/api/system-api', () => ({ getSystemApi: () => ({ updateNamedConfiguration: update }) }));
vi.mock('hooks/useApi', () => ({ useApi: () => ({ api: {} }) }));
vi.mock('hooks/useNamedConfiguration', async importOriginal => ({
    ...await importOriginal<typeof import('hooks/useNamedConfiguration')>(),
    useNamedConfiguration: settings
}));
vi.mock('apps/dashboard/features/libraries/api/useCultures', () => ({
    useCultures: () => ({ data: [{ TwoLetterISOLanguageName: 'es' }] })
}));
vi.mock('components/Page', () => ({ default: ({ children }: React.PropsWithChildren) => children }));
vi.mock('components/loading/LoadingComponent', () => ({ default: () => null }));
vi.mock('lib/globalize', () => ({ default: { getCurrentLocale: () => 'es', translate: (key: string) => key } }));

const filter = { EnableSubtitleLanguageFilter: true, SubtitleExtractionLanguages: [ 'es-ES' ] };

async function renderSettings(data: typeof filter & { EnableSubtitleExtractionOnImport?: boolean }) {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    settings.mockReturnValue({ data });
    const container = document.createElement('div');
    const root = createRoot(container);
    const client = new QueryClient();
    await act(async () => root.render(<QueryClientProvider client={client}><Component /></QueryClientProvider>));
    return { container, unmount: () => act(() => root.unmount()) };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

it('saves automatic extraction independently of the selected languages', async () => {
    const { container, unmount } = await renderSettings({ ...filter, EnableSubtitleExtractionOnImport: false });
    try {
        const switches = container.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
        expect(switches).toHaveLength(2);
        expect(switches[0].checked).toBe(false);
        await act(async () => switches[0].click());
        expect(switches[1].checked).toBe(true);
        await act(async () => container.querySelector<HTMLButtonElement>('button[type=button].MuiButton-root')?.click());
        expect(update).toHaveBeenCalledWith({ key: 'doxflix', body: { ...filter, EnableSubtitleExtractionOnImport: true } });
    } finally {
        await unmount();
    }
});

it('keeps only the language filter on older servers', async () => {
    const { container, unmount } = await renderSettings(filter);
    try {
        expect(container.querySelectorAll('input[type=checkbox]')).toHaveLength(1);
    } finally {
        await unmount();
    }
});
