import type { Api } from '@jellyfin/sdk/lib/api';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getShowApi } from '@jellyfin/sdk/lib/utils/api/show-api';
import type { AxiosRequestConfig } from 'axios';

import { defaultConfiguration, defaultEntry, defaultStyle, type SliderConfiguration, type SliderEntry } from './model';

// eslint-disable-next-line compat/compat -- The legacy entrypoint loads abortcontroller-polyfill.
export const newController = () => new AbortController();

const root = '/Doxflix/Slider';
export type Library = Record<string, BaseItemDto>;

async function request<T>(api: Api, path: string, options: AxiosRequestConfig = {}) {
    const response = await api.axiosInstance.request<T>({
        ...options,
        url: api.getUri(root + path),
        headers: { Authorization: api.authorizationHeader, ...options.headers }
    });
    return response.data;
}

// Older servers and manifests can omit new fields and null end positions.
function withDefaults(config: SliderConfiguration): SliderConfiguration {
    return {
        ...defaultConfiguration,
        ...config,
        Style: {
            ...defaultStyle,
            ...config.Style,
            Solid: config.Style?.Solid ?? 0,
            BottomDarkness: config.Style?.BottomDarkness ?? Math.round((config.Style?.Darkness ?? defaultStyle.Darkness) * 0.8)
        },
        Entries: config.Entries.map(entry => ({ ...defaultEntry, ...entry }))
    };
}

export const readSlider = (api: Api, admin: boolean, signal?: AbortSignal) =>
    request<SliderConfiguration>(api, admin ? '/Configuration' : '', { signal }).then(withDefaults);

export const saveSlider = (api: Api, data: SliderConfiguration) =>
    request<SliderConfiguration>(api, '/Configuration', { method: 'PUT', data }).then(withDefaults);

export const upload = (api: Api, data: File, signal: AbortSignal, progress: (value: number) => void) =>
    request<string>(api, '/Assets', {
        method: 'POST',
        signal,
        data,
        headers: { 'Content-Type': data.type },
        onUploadProgress: e => progress(Math.round(e.loaded * 100 / data.size))
    });

export const discard = (api: Api, id: string) =>
    request<void>(api, '/Assets/' + encodeURIComponent(id), { method: 'DELETE' });

export const assetUrl = (api: Api, id: string) =>
    api.getUri(root + '/Assets/' + encodeURIComponent(id), { ApiKey: api.accessToken });

export function picture(api: Api, item: BaseItemDto, source: string, width: number) {
    if (source.includes('.')) return assetUrl(api, source);
    if (!source || source === 'Text') return undefined;
    const [ type, index ] = source.split('/');
    const tag = type === 'Backdrop' ? item.BackdropImageTags?.[Number(index)] : item.ImageTags?.[type];
    return api.getUri('/Items/' + item.Id + '/Images/' + source, { maxWidth: width, tag });
}

export function background(item: BaseItemDto) {
    if (item.BackdropImageTags?.length) return 'Backdrop/0';
    if (item.ImageTags?.Thumb) return 'Thumb/0';
    return item.ImageTags?.Primary ? 'Primary/0' : '';
}

export function thumbnail(api: Api, entry: SliderEntry, item: BaseItemDto) {
    return picture(api, item, entry.Thumbnail || entry.Background || background(item), 360);
}

export async function titles(api: Api, userId: string, ids: string[], signal: AbortSignal): Promise<Library> {
    if (!ids.length) return {};
    const response = await getLibraryApi(api).getItems({
        userId, ids: Array.from(new Set(ids)), fields: [ 'Overview' ], recursive: true,
        collapseBoxSetItems: false, enableUserData: false
    }, { signal });
    const library: Library = {};
    for (const item of response.data.Items || []) {
        if (item.Id) library[item.Id.replace(/-/g, '')] = item;
    }
    return library;
}

export const findTitle = (library: Library, entry: SliderEntry) => library[entry.ItemId.replace(/-/g, '')];

export async function firstEpisode(api: Api, userId: string, seriesId: string, signal: AbortSignal) {
    const response = await getShowApi(api).getEpisodes({
        seriesId, userId, isMissing: false, enableImages: false, enableUserData: false
    }, { signal });
    return (response.data.Items || [])
        .filter(item => item.Id && item.ParentIndexNumber !== 0 && !item.IsPlaceHolder && item.PlayAccess !== 'None')
        .sort((a, b) => (a.ParentIndexNumber ?? Infinity) - (b.ParentIndexNumber ?? Infinity)
            || (a.IndexNumber ?? Infinity) - (b.IndexNumber ?? Infinity))[0];
}
