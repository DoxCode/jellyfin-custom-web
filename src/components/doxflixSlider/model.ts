export interface SliderBadge {
    Text: string
    TextColor: string
    Background: string
    Border: string
    Opacity: number
    Shape: 'Bevel' | 'Square' | 'Rounded' | 'Pill'
    Filled: boolean
    Size: number
    Thickness: number
    Uppercase: boolean
}

export const defaultBadge: SliderBadge = {
    Text: '',
    TextColor: '#FFB000',
    Background: '#000000',
    Border: '#FFB000',
    Opacity: 30,
    Shape: 'Bevel',
    Filled: false,
    Size: 14,
    Thickness: 1,
    Uppercase: true
};

export interface VideoFrame {
    Fit: 'Cover' | 'Contain'
    Zoom: number
    X?: number | null
    Y?: number | null
}

export interface Shading {
    Shade: string
    Darkness: number
    Gradient: number
    ShowGradient: boolean
    GradientSide: 'Auto' | 'Left' | 'Right' | 'Bottom'
    Solid: number
    BottomShadow: boolean
    BottomDarkness: number
    BottomExtent: number
}

export interface SliderEntry {
    VideoFrame?: VideoFrame | null
    MobileVideoFrame?: VideoFrame | null
    Shading?: Shading | null
    ItemId: string
    Enabled: boolean
    Background: string
    Thumbnail: string
    Logo: string
    Media: 'Image' | 'Upload' | 'Local' | 'YouTube'
    Trailer: string
    VideoLayout: 'Inherit' | 'Inset' | 'Full'
    VideoAutoplay: 'Inherit' | 'On' | 'Off'
    StartSeconds: number
    EndSeconds: number | null
    DescriptionMode: 'Auto' | 'Custom' | 'Hidden'
    Description: string
    ShowPlay: boolean
    ShowInfo: boolean
    PlayLabel: string
    InfoLabel: string
    Seconds: number
    X: number
    Y: number
    Badges: SliderBadge[]
}

export const defaultEntry: SliderEntry = {
    ItemId: '',
    Enabled: true,
    Background: '',
    Thumbnail: '',
    Logo: '',
    Media: 'Image',
    Trailer: '',
    VideoLayout: 'Inherit',
    VideoAutoplay: 'Inherit',
    StartSeconds: 0,
    EndSeconds: null,
    DescriptionMode: 'Auto',
    Description: '',
    ShowPlay: true,
    ShowInfo: true,
    PlayLabel: '',
    InfoLabel: '',
    Seconds: 0,
    X: 50,
    Y: 50,
    Badges: []
};

export interface SliderStyle extends Shading {
    VideoFrame: VideoFrame
    MobileVideoFrame?: VideoFrame | null
    Layout: 'Panoramic' | 'Cinematic'
    ShowThumbnails: boolean
    ShowCarouselProgress: boolean
    Profile: 'Doxflix' | 'Theme' | 'Custom'
    Accent: string
    TextColor: string
    DesktopHeight: number
    TabletHeight: number
    MobileHeight: number
    TvHeight: number
    Margin: number
    Width: number
    LogoWidth: number
    LogoHeight: number
    Alignment: 'Left' | 'Center' | 'Right'
    FontSize: number
    Lines: number
    ButtonShape: 'Bevel' | 'Square' | 'Rounded' | 'Pill'
    ButtonSize: number
    ButtonBorder: number
    ButtonText: string
    Icons: boolean
    Thumbnails: number
    ThumbWidth: number
    Gap: number
    Side: 'Right' | 'Left'
    Highlight: string
    Controls: boolean
    Progress: boolean
    Times: boolean
    ControlColor: string
    Transition: 'Fade' | 'Slide' | 'None'
    TransitionMs: number
}

export const defaultStyle: SliderStyle = {
    Layout: 'Panoramic',
    ShowThumbnails: true,
    ShowCarouselProgress: true,
    Profile: 'Doxflix',
    Accent: '#FFB000',
    TextColor: '#FFFFFF',
    Shade: '#000000',
    Darkness: 95,
    Gradient: 62,
    ShowGradient: true,
    GradientSide: 'Auto',
    Solid: 20,
    BottomShadow: true,
    BottomDarkness: 76,
    BottomExtent: 32,
    VideoFrame: { Fit: 'Cover', Zoom: 100 },
    MobileVideoFrame: null,
    DesktopHeight: 37,
    TabletHeight: 44,
    MobileHeight: 54,
    TvHeight: 42,
    Margin: 5,
    Width: 34,
    LogoWidth: 360,
    LogoHeight: 76,
    Alignment: 'Left',
    FontSize: 15,
    Lines: 3,
    ButtonShape: 'Bevel',
    ButtonSize: 16,
    ButtonBorder: 1,
    ButtonText: '#090909',
    Icons: true,
    Thumbnails: 4,
    ThumbWidth: 126,
    Gap: 10,
    Side: 'Right',
    Highlight: '#FFB000',
    Controls: true,
    Progress: true,
    Times: true,
    ControlColor: '#FFFFFF',
    Transition: 'Fade',
    TransitionMs: 450
};

export interface SliderConfiguration {
    Revision: number
    Enabled: boolean
    Desktop: boolean
    Tablet: boolean
    Mobile: boolean
    Tv: boolean
    Advance: 'Content' | 'Interval' | 'Manual'
    Seconds: number
    VideoLayout: 'Auto' | 'Inset' | 'Full'
    Autoplay: boolean
    Muted: boolean
    Loop: boolean
    Random: boolean
    PauseOnHover: boolean
    Style: SliderStyle
    Entries: SliderEntry[]
}

export const defaultConfiguration: SliderConfiguration = {
    Revision: 0,
    Enabled: false,
    Desktop: true,
    Tablet: true,
    Mobile: true,
    Tv: true,
    Advance: 'Content',
    Seconds: 8,
    VideoLayout: 'Auto',
    Autoplay: true,
    Muted: true,
    Loop: true,
    Random: false,
    PauseOnHover: true,
    Style: defaultStyle,
    Entries: []
};
