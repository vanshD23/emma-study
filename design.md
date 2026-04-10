# StudySpace — Design System

## Vibe
Minimal, feminine, aesthetic "study journal" — like a beautiful notebook meets a smart app. Calm, focused, not sterile.

## Color Palette
```css
--ss-bg:        #FAFAF8   /* warm white background */
--ss-surface:   #FFFFFF   /* card surfaces */
--ss-rose:      #E8B4B8   /* dusty rose — primary accent */
--ss-rose-dark: #D4949A   /* deeper rose for hover */
--ss-rose-pale: #F7E8EA   /* pale rose for tinted backgrounds */
--ss-sage:      #A8C5B5   /* sage green — secondary accent */
--ss-sage-pale: #E8F2ED   /* pale sage tint */
--ss-lavender:  #C5B8E8   /* lavender — tertiary highlight */
--ss-lav-pale:  #F0EDFB   /* pale lavender tint */
--ss-text:      #2D2D2D   /* charcoal main text */
--ss-text-muted:#7A7A7A   /* muted labels */
--ss-border:    #EBEBEB   /* gossamer dividers */
```

## Typography
- **Display / Headings**: `Fraunces` — a variable serif with optical sizes, warmth and editorial feel
- **Body / UI**: `DM Sans` — clean, geometric, readable at small sizes
- Import from Google Fonts

## Spacing & Radius
- Generous whitespace — breathe
- Radius: 12px for cards, 8px for inputs, 24px for pills/badges
- No heavy drop shadows — use `box-shadow: 0 1px 3px rgba(0,0,0,0.06)` only

## Layout
- Sidebar navigation: 240px fixed, warm white, subtle border-right
- Content area: max 1100px, centered
- Page headers: large Fraunces heading + small DM Sans subtitle

## Iconography
- Lucide icons, stroke weight 1.5, size 18–20px

## Motion
- Page load: staggered fade+slide up (100ms stagger)
- Card hover: subtle translateY(-2px) + shadow lift
- Transitions: 200ms ease

## States
- Active nav item: rose tint background + rose text
- Loading: soft pulse animation on skeleton
- Empty state: centered illustration + Fraunces italic message
