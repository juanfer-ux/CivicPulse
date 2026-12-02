# Icons (Carbon, with Phosphor behind it)

Owner, 2026-12-02. Decision: [0052](../decisions/0052-carbon-icons.md). Code: `src/components/icons.tsx` (every interface screen imports from it, not from Phosphor).

## Rules
- Icons are **Carbon** (IBM). Each is drawn on a 32 px grid with 2 px strokes, so it is sharpest at **16 px** (a 1 px line on the pixel grid) and at 32 px. At 20 and 24 px the line is 1.25 and 1.5 px and a little softer; under 16 px it is under 1 px and looks cracked: use 16 px as the smallest.
- `fill` and `bold` in the code use Carbon's **filled** version when the icon has one (it is often a filled circle, square or shape of its own, not the same outline made solid); icons with no filled version stay regular. Informing icons may be solid, icons in an action or interaction are regular (decision 0050); bold is only the send arrow and the Stat Trend icons.
- An icon Carbon does not have is **Phosphor's**, as before. The map place-category icons (`placeIcons.ts`, `markerIcons.ts`, `CategoryIconGallery`) stay Phosphor.
- Adding an icon: find its Carbon name, add it to `icons.tsx` with the same export name as Phosphor's, and a row below.

## Mapping (Phosphor name → Carbon name)

| Phosphor | Carbon | Filled version |
|---|---|---|
| ArrowDown | ArrowDown | — |
| ArrowRight | ArrowRight | — |
| ArrowSquareOut | Launch | — |
| ArrowUp | ArrowUp | — |
| ArrowsClockwise | Renew | — |
| Barricade | TrafficCone | — |
| BookmarkSimple | Bookmark | BookmarkFilled |
| Buildings | Building | — |
| Bus | Bus | — |
| Calendar | Calendar | — |
| CalendarBlank | Calendar | — |
| CalendarCheck | Calendar | — |
| CalendarDot | Calendar | — |
| CalendarDots | Calendar | — |
| CalendarPlus | CalendarAdd | — |
| CalendarStar | Calendar | — |
| Car | Car | — |
| CarProfile | Car | — |
| CarSimple | Car | — |
| CaretDown | CaretDown | — |
| CaretLeft | CaretLeft | — |
| CaretRight | CaretRight | — |
| CaretUp | CaretUp | — |
| ChartBar | ChartBar | — |
| ChartScatter | ChartScatter | — |
| Chat | Chat | — |
| ChatCircle | Chat | — |
| ChatCircleDots | Chat | — |
| ChatCircleText | Chat | — |
| ChatText | Chat | — |
| Check | Checkmark | CheckmarkFilled |
| CheckCircle | CheckmarkOutline | — |
| Circle | CircleDash | — |
| CircleHalf | Contrast | — |
| CircleNotch | CircleDash | — |
| ClipboardText | Copy | — |
| Clock | Time | TimeFilled |
| Compass | Compass | — |
| DotsSixVertical | DragVertical | — |
| DotsThree | OverflowMenuHorizontal | — |
| DotsThreeVertical | OverflowMenuVertical | — |
| EyeSlash | ViewOff | ViewOffFilled |
| FileText | Document | — |
| Flag | Flag | FlagFilled |
| FolderOpen | FolderOpen | — |
| ForkKnife | Restaurant | — |
| FunnelSimple | Filter | FilterFilled |
| GearSix | Settings | — |
| Hash | Hashtag | — |
| Headset | Headset | — |
| House | Home | — |
| Image | Image | — |
| Info | Information | InformationFilled |
| Jeep | Car | — |
| List | List | — |
| MagnifyingGlass | Search | — |
| MapPin | Location | LocationFilled |
| Megaphone | Bullhorn | — |
| Minus | Subtract | SubtractFilled |
| MinusCircle | SubtractAlt | — |
| Motorcycle | Car | — |
| NotePencil | Edit | — |
| PaperPlaneTilt | Send | SendFilled |
| Pause | Pause | PauseFilled |
| Play | Play | PlayFilled |
| Plus | Add | AddFilled |
| PlusCircle | AddAlt | — |
| PoliceCar | Car | — |
| Prohibit | Misuse | — |
| PushPin | Pin | PinFilled |
| Question | Help | HelpFilled |
| SidebarSimple | SidePanelOpen | SidePanelOpenFilled |
| SignOut | Logout | — |
| Siren | Alarm | — |
| SlidersHorizontal | SettingsAdjust | — |
| Sparkle | MagicWand | MagicWandFilled |
| SquaresFour | Grid | — |
| Stack | Layers | — |
| StarFour | MagicWand | MagicWandFilled |
| Storefront | Store | — |
| ThumbsDown | ThumbsDown | ThumbsDownFilled |
| ThumbsUp | ThumbsUp | ThumbsUpFilled |
| Trash | TrashCan | — |
| TrendDown | ArrowDownRight | — |
| Truck | DeliveryTruck | — |
| UserCheck | UserFollow | — |
| Van | Van | — |
| VideoCamera | Video | VideoFilled |
| Warning | Warning | WarningFilled |
| WarningCircle | ErrorOutline | — |
| Wheelchair | Accessibility | — |
| Wrench | Tools | — |
| X | Close | CloseFilled |

**Phosphor only (no Carbon version):** Garage, LetterCircleP, Scroll, SteeringWheel, TrafficSignal.
