import React, { useCallback, useEffect, useState } from 'react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

import { useApi } from 'hooks/useApi';
import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';
import { newController, firstEpisode, picture } from './api';
import type { SliderEntry, SliderStyle } from './model';
import { t } from './strings';

export const icon = (name: string) => <span className={'material-icons ' + name} aria-hidden='true' />;

interface DetailsProps {
    item: BaseItemDto
    entry: SliderEntry
    style: SliderStyle
    preview: boolean
    stop: () => void
    playTrailer?: () => void
}

export default function SlideDetails({ item, entry, style, preview, stop, playTrailer }: Readonly<DetailsProps>) {
    const { api, user } = useApi();
    const [ failed, setFailed ] = useState<string>();
    const [ episode, setEpisode ] = useState<BaseItemDto>();
    const [ message, setMessage ] = useState('');
    const series = item.Type === 'Series';
    const target = series ? episode : item;
    const logo = api && picture(api, item, entry.Logo || (item.ImageTags?.Logo ? 'Logo/0' : ''), 900);
    const description = entry.DescriptionMode === 'Custom' ? entry.Description : item.Overview?.replace(/<[^<>]*>/g, '');
    const action = useCallback((play: boolean) => {
        if (preview) {
            setMessage(t('Demo') + ' · ' + (play ? t('Play') : t('Info')));
            return;
        }
        stop();
        if (play && target) {
            playbackManager.play({ items: [ target ], startPositionTicks: 0 })
                .catch(() => setMessage(t('PlayError')));
        } else { appRouter.showItem(item); }
    }, [ preview, item, stop, target ]);
    useEffect(() => {
        if (!series || !api || !user?.Id || !entry.ShowPlay || preview) return;
        const controller = newController();
        firstEpisode(api, user.Id, entry.ItemId, controller.signal)
            .then(result => {
                if (!controller.signal.aborted) setEpisode(result);
            })
            .catch(() => {
                if (!controller.signal.aborted) setMessage(t('PlayError'));
            });
        return () => controller.abort();
    }, [ api, user?.Id, entry.ItemId, series, preview, entry.ShowPlay ]);

    const play = useCallback(() => action(true), [ action ]);
    const info = useCallback(() => action(false), [ action ]);
    const hideLogo = useCallback(() => setFailed(logo), [ logo ]);

    return (
        <div className='dfx-copy' style={{ textAlign: style.Alignment.toLowerCase() as 'center' | 'left' | 'right' }}>
            {!!entry.Badges.length && <div className='dfx-badges'>
                {entry.Badges.map((badge, i) => <span key={i === 0 ? 'first' : 'second'} className={'dfx-shape dfx-' + badge.Shape} style={{
                    color: badge.TextColor,
                    backgroundColor: badge.Background + (badge.Filled ? 'ff' : ('0' + Math.round(badge.Opacity * 2.55).toString(16)).slice(-2)),
                    borderColor: badge.Border, borderWidth: badge.Thickness, fontSize: badge.Size,
                    textTransform: badge.Uppercase ? 'uppercase' : 'none'
                }}>{badge.Text}</span>)}
            </div>}
            {logo && failed !== logo ?
                <img className='dfx-logo' src={logo} alt={item.Name || ''} style={{ maxWidth: style.LogoWidth, maxHeight: style.LogoHeight }} onError={hideLogo} /> :
                <div className='dfx-title'>{item.Name}</div>}
            {entry.DescriptionMode !== 'Hidden' && description && (
                <div className='dfx-description' style={{
                    fontSize: `var(--dfx-description-size, ${style.FontSize}px)`, WebkitLineClamp: style.Lines,
                    maxHeight: `min(var(--dfx-description-limit, 100vh), ${style.Lines * 1.35}em)`
                }}>
                    {description}
                </div>
            )}
            <div className={entry.ShowPlay && entry.ShowInfo && playTrailer ? 'dfx-actions dfx-three' : 'dfx-actions'}>
                {entry.ShowPlay && <button type='button' className={'dfx-action dfx-primary dfx-shape dfx-' + style.ButtonShape}
                    style={{ color: style.ButtonText, borderWidth: style.ButtonBorder }}
                    disabled={!target && !preview} title={!target && !preview ? t('NoEpisodes') : undefined}
                    onClick={play}>
                    {style.Icons && icon('play_arrow')}<span className='dfx-label'>{entry.PlayLabel || t('Play')}</span>
                </button>}
                {playTrailer && <button type='button' className={'dfx-action dfx-shape dfx-' + style.ButtonShape}
                    style={{ borderWidth: style.ButtonBorder }} onClick={playTrailer}>
                    {style.Icons && icon('play_arrow')}<span className='dfx-label'>{t('PlayTrailer')}</span>
                </button>}
                {entry.ShowInfo && <button type='button' className={'dfx-action dfx-shape dfx-' + style.ButtonShape}
                    style={{ borderWidth: style.ButtonBorder }} onClick={info}>
                    {style.Icons && icon('info_outline')}<span className='dfx-label'>{entry.InfoLabel || t('Info')}</span>
                </button>}
            </div>
            {message && <small role='status'>{message}</small>}
        </div>
    );
}
