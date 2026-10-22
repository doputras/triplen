import type * as React from 'react';

export type IconName = 'bag' | 'heart' | 'search' | 'user' | 'menu' | 'close' | 'chevron-down' | 'chevron-right' | 'plus' | 'minus' | 'check' | 'info' | 'truck' | 'return' | 'ruler' | 'chat' | 'moon' | 'sparkle' | 'care-wash-30' | 'care-no-bleach' | 'care-iron-low' | 'care-no-tumble' | 'care-line-dry' | 'care-no-dryclean';
export type FabricPattern = 'dot' | 'gingham' | 'stripe' | 'ticking' | 'solid' | 'image';

export interface IconProps { name: IconName; size?: number; label?: string; strokeWidth?: number; className?: string }
export declare function Icon(props: IconProps): React.ReactElement;

export interface LogoProps { variant?: 'lockup' | 'mark'; ink?: 'gold' | 'night' | 'cream'; height?: number; alt?: string; src?: string; className?: string; style?: React.CSSProperties }
export declare function Logo(props: LogoProps): React.ReactElement;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'quiet'; size?: 'sm' | 'md' | 'lg'; icon?: IconName; iconAfter?: IconName; full?: boolean; href?: string }
export declare function Button(props: ButtonProps): React.ReactElement;

export interface BadgeProps { tone?: 'neutral' | 'new' | 'limited' | 'sale' | 'success' | 'soldout'; children?: React.ReactNode; className?: string }
export declare function Badge(props: BadgeProps): React.ReactElement;

export interface PriceTagProps { price: number; compareAt?: number; size?: 'md' | 'lg'; showSaving?: boolean; className?: string }
export declare function PriceTag(props: PriceTagProps): React.ReactElement;

export interface PatternSwatchProps { pattern?: FabricPattern; color?: string; ground?: string; image?: string; imagePosition?: string; size?: number; label: string; selected?: boolean; onClick?: () => void; className?: string }
export declare function PatternSwatch(props: PatternSwatchProps): React.ReactElement;

export interface CutOption { value: string; label: string; detail?: string; drawing?: 'short-sleeve' | 'long-sleeve' | 'short-legs' | 'long-legs'; disabled?: boolean }
export interface CutPickerProps { options: CutOption[]; value?: string; defaultValue?: string; onChange?: (value: string) => void; legend?: string; name?: string; className?: string }
export declare function CutPicker(props: CutPickerProps): React.ReactElement;

export interface SizePickerProps { sizes?: { size: string; available?: boolean }[]; value?: string | null; defaultValue?: string; onChange?: (size: string) => void; onGuide?: () => void; note?: string; legend?: string; name?: string; className?: string }
export declare function SizePicker(props: SizePickerProps): React.ReactElement;

export interface QuantityStepperProps { value?: number; defaultValue?: number; min?: number; max?: number; onChange?: (n: number) => void; label?: string; className?: string }
export declare function QuantityStepper(props: QuantityStepperProps): React.ReactElement;

export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> { label: string; hint?: string; error?: string; action?: React.ReactNode }
export declare function TextField(props: TextFieldProps): React.ReactElement;

export interface InlineMessageProps { tone?: 'success' | 'danger' | 'info' | 'gift'; title?: string; icon?: IconName; children?: React.ReactNode; className?: string }
export declare function InlineMessage(props: InlineMessageProps): React.ReactElement;

export interface ProductCardProps { image?: string; hoverImage?: string; imagePosition?: string; imageAlt?: string; cut?: string; name: string; price: number; compareAt?: number; badge?: string; badgeTone?: BadgeProps['tone']; swatches?: PatternSwatchProps[]; href?: string; onWishlist?: () => void; wishlisted?: boolean; soldOut?: boolean; className?: string }
export declare function ProductCard(props: ProductCardProps): React.ReactElement;

export interface SizeChartData { title: string; columns: string[]; labels: string[]; rows: (string | number)[][] }
export interface SizeChartProps { garment?: 'short-sleeve' | 'long-pants'; highlight?: string; data?: SizeChartData; className?: string }
export declare function SizeChart(props: SizeChartProps): React.ReactElement;

export interface SplitHeadlineProps { bold: string; italic: string; size?: 'sm' | 'md' | 'lg' | 'social'; as?: keyof JSX.IntrinsicElements; tone?: 'inverse'; className?: string }
export declare function SplitHeadline(props: SplitHeadlineProps): React.ReactElement;

export interface RicRacDividerProps { tone?: 'plum' | 'gold' | 'ink'; className?: string }
export declare function RicRacDivider(props: RicRacDividerProps): React.ReactElement;

export interface AnnouncementBarProps { children: React.ReactNode; icon?: IconName | false; href?: string; linkLabel?: string; className?: string }
export declare function AnnouncementBar(props: AnnouncementBarProps): React.ReactElement;

export interface DetailCalloutProps { image: string; label: string; shape?: 'rect' | 'round'; zoom?: number; position?: string; alt?: string; className?: string }
export declare function DetailCallout(props: DetailCalloutProps): React.ReactElement;

export interface CareLabelProps { items?: IconName[]; compact?: boolean; className?: string }
export declare function CareLabel(props: CareLabelProps): React.ReactElement;

export interface HangTagProps { side?: 'front' | 'back'; product?: string; cut?: string; size?: string; care?: IconName[]; composition?: string; price?: number; sku?: string; tagline?: string }
export declare function HangTag(props: HangTagProps): React.ReactElement;

export interface SocialFrameProps { format?: 'post' | 'story' | 'square'; tone?: 'linen' | 'plum'; image?: string; imagePosition?: string; eyebrow?: string; bold?: string; italic?: string; line?: string; width?: number; handle?: boolean }
export declare function SocialFrame(props: SocialFrameProps): React.ReactElement;

export declare function formatIDR(n: number): string;

declare global { interface Window { TripleN: { Icon: typeof Icon; Logo: typeof Logo; Button: typeof Button; Badge: typeof Badge; PriceTag: typeof PriceTag; PatternSwatch: typeof PatternSwatch; CutPicker: typeof CutPicker; SizePicker: typeof SizePicker; QuantityStepper: typeof QuantityStepper; TextField: typeof TextField; InlineMessage: typeof InlineMessage; ProductCard: typeof ProductCard; SizeChart: typeof SizeChart; SplitHeadline: typeof SplitHeadline; RicRacDivider: typeof RicRacDivider; AnnouncementBar: typeof AnnouncementBar; DetailCallout: typeof DetailCallout; CareLabel: typeof CareLabel; HangTag: typeof HangTag; SocialFrame: typeof SocialFrame; formatIDR: typeof formatIDR } } }
