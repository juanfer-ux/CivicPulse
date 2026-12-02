# Icons (Fluent System Icons, with Phosphor behind it)

Owner, 2026-12-02. Decision: [0052](../decisions/0052-fluent-icons.md). Code: `src/components/icons.tsx` (every interface screen imports from it, not from Phosphor).

## Rules
- Each icon is a Fluent drawing made for its size: **12, 16, 20 and 24 px**, in **Regular** and **Filled**. The size is the one the icon has on screen, snapped to the nearest drawing (14 px and under 14 use 12 or 16; 18 uses 20; above 24 the 24 drawing is scaled). 14, 18 and 22 px are not drawn: avoid them.
- `fill` and `bold` in the code are the Filled drawing (bold is only the send arrow and the Stat Trend icons, see decision 0050; it has no Fluent drawing). Informing icons may be solid, icons in an action or interaction are regular (0050).
- An icon with no drawing at the size asked, or no Fluent version at all, is **Phosphor's**, as before. The map place-category icons (`placeIcons.ts`, `markerIcons.ts`, `CategoryIconGallery`) stay Phosphor.
- Adding an icon: find its Fluent name, add its sizes to `icons.tsx` with the same export name as Phosphor's, and a row below.

## Mapping (Phosphor name → Fluent name, sizes drawn)

| Phosphor | Fluent | Regular | Filled |
|---|---|---|---|
| ArrowDown | ArrowDown | 12/16/20/24 | 12/16/20/24 |
| ArrowRight | ArrowRight | 12/16/20/24 | 12/16/20/24 |
| ArrowSquareOut | Open | 12/16/20/24 | 12/16/20/24 |
| ArrowUp | ArrowUp | 12/16/20/24 | 12/16/20/24 |
| ArrowsClockwise | ArrowSync | 12/16/20/24 | 12/16/20/24 |
| Barricade | RoadCone | 16/20/24 | 16/20/24 |
| BookmarkSimple | Bookmark | 12/16/20/24 | 12/16/20/24 |
| Buildings | BuildingMultiple | 16/20/24 | 16/20/24 |
| Bus | VehicleBus | 16/20/24 | 16/20/24 |
| Calendar | Calendar | 12/16/20/24 | 12/16/20/24 |
| CalendarBlank | Calendar | 12/16/20/24 | 12/16/20/24 |
| CalendarCheck | CalendarCheckmark | 16/20/24 | 16/20/24 |
| CalendarDot | CalendarLtr | 12/16/20/24 | 12/16/20/24 |
| CalendarDots | CalendarLtr | 12/16/20/24 | 12/16/20/24 |
| CalendarPlus | CalendarAdd | 16/20/24 | 16/20/24 |
| CalendarStar | CalendarStar | 16/20/24 | 16/20/24 |
| Car | VehicleCar | 16/20/24 | 16/20/24 |
| CarProfile | VehicleCarProfileLtr | 16/20/24 | 16/20/24 |
| CarSimple | VehicleCar | 16/20/24 | 16/20/24 |
| CaretDown | CaretDown | 12/16/20/24 | 12/16/20/24 |
| CaretLeft | CaretLeft | 12/16/20/24 | 12/16/20/24 |
| CaretRight | CaretRight | 12/16/20/24 | 12/16/20/24 |
| CaretUp | CaretUp | 12/16/20/24 | 12/16/20/24 |
| ChartBar | DataBarVertical | 16/20/24 | 16/20/24 |
| ChartScatter | DataScatter | 20/24 | 20/24 |
| Chat | Chat | 12/16/20/24 | 12/16/20/24 |
| ChatCircle | Chat | 12/16/20/24 | 12/16/20/24 |
| ChatCircleDots | Chat | 12/16/20/24 | 12/16/20/24 |
| ChatCircleText | Chat | 12/16/20/24 | 12/16/20/24 |
| ChatText | Chat | 12/16/20/24 | 12/16/20/24 |
| Check | Checkmark | 12/16/20/24 | 12/16/20/24 |
| CheckCircle | CheckmarkCircle | 12/16/20/24 | 12/16/20/24 |
| Circle | Circle | 12/16/20/24 | 12/16/20/24 |
| CircleHalf | CircleHalfFill | 12/16/20/24 | 12/16/20/24 |
| CircleNotch | ArrowClockwise | 12/16/20/24 | 12/16/20/24 |
| ClipboardText | Clipboard | 12/16/20/24 | 12/16/20/24 |
| Clock | Clock | 12/16/20/24 | 12/16/20/24 |
| Compass | CompassNorthwest | 16/20/24 | 16/20/24 |
| DotsSixVertical | ReOrderDotsVertical | 16/20/24 | 16/20/24 |
| DotsThree | MoreHorizontal | 16/20/24 | 16/20/24 |
| DotsThreeVertical | MoreVertical | 16/20/24 | 16/20/24 |
| EyeSlash | EyeOff | 16/20/24 | 16/20/24 |
| FileText | DocumentText | 16/20/24 | 16/20/24 |
| Flag | Flag | 16/20/24 | 16/20/24 |
| FolderOpen | FolderOpen | 16/20/24 | 16/20/24 |
| ForkKnife | Food | 16/20/24 | 16/20/24 |
| FunnelSimple | Filter | 12/16/20/24 | 12/16/20/24 |
| GearSix | Settings | 16/20/24 | 16/20/24 |
| Hash | NumberSymbol | 16/20/24 | 16/20/24 |
| Headset | Headset | 16/20/24 | 16/20/24 |
| House | Home | 12/16/20/24 | 12/16/20/24 |
| Image | Image | 16/20/24 | 16/20/24 |
| Info | Info | 12/16/20/24 | 12/16/20/24 |
| Jeep | VehicleCar | 16/20/24 | 16/20/24 |
| List | List | 16/20/24 | 16/20/24 |
| MagnifyingGlass | Search | 12/16/20/24 | 12/16/20/24 |
| MapPin | Location | 12/16/20/24 | 12/16/20/24 |
| Megaphone | Megaphone | 12/16/20/24 | 12/16/20/24 |
| Minus | Subtract | 12/16/20/24 | 12/16/20/24 |
| MinusCircle | SubtractCircle | 12/16/20/24 | 12/16/20/24 |
| Motorcycle | VehicleMotorcycle | 16/20/24 | 16/20/24 |
| NotePencil | NoteEdit | 20/24 | 20/24 |
| PaperPlaneTilt | Send | 16/20/24 | 16/20/24 |
| Pause | Pause | 12/16/20/24 | 12/16/20/24 |
| Play | Play | 12/16/20/24 | 12/16/20/24 |
| Plus | Add | 12/16/20/24 | 12/16/20/24 |
| PlusCircle | AddCircle | 12/16/20/24 | 12/16/20/24 |
| PoliceCar | VehicleCar | 16/20/24 | 16/20/24 |
| Prohibit | Prohibited | 12/16/20/24 | 12/16/20/24 |
| PushPin | Pin | 12/16/20/24 | 12/16/20/24 |
| Question | Question | 16/20/24 | 16/20/24 |
| SidebarSimple | PanelLeft | 16/20/24 | 16/20/24 |
| SignOut | ArrowExit | 12/16/20/24 | 12/16/20/24 |
| Siren | Alert | 12/16/20/24 | 12/16/20/24 |
| SlidersHorizontal | Options | 16/20/24 | 16/20/24 |
| Sparkle | Sparkle | 12/16/20/24 | 12/16/20/24 |
| SquaresFour | Grid | 16/20/24 | 16/20/24 |
| Stack | Stack | 16/20/24 | 16/20/24 |
| StarFour | Sparkle | 12/16/20/24 | 12/16/20/24 |
| Storefront | BuildingShop | 16/20/24 | 16/20/24 |
| ThumbsDown | ThumbDislike | 16/20/24 | 16/20/24 |
| ThumbsUp | ThumbLike | 16/20/24 | 16/20/24 |
| Trash | Delete | 12/16/20/24 | 12/16/20/24 |
| TrendDown | ArrowTrendingDown | 16/20/24 | 16/20/24 |
| Truck | VehicleTruck | 16/20/24 | 16/20/24 |
| UserCheck | PersonAvailable | 16/20/24 | 16/20/24 |
| Van | VehicleTruck | 16/20/24 | 16/20/24 |
| VideoCamera | Video | 16/20/24 | 16/20/24 |
| Warning | Warning | 12/16/20/24 | 12/16/20/24 |
| WarningCircle | ErrorCircle | 12/16/20/24 | 12/16/20/24 |
| Wheelchair | WheelchairAccess | 16/20/24 | 16/20/24 |
| Wrench | Wrench | 16/20/24 | 16/20/24 |
| X | Dismiss | 12/16/20/24 | 12/16/20/24 |

**Phosphor only (no Fluent version):** Garage, LetterCircleP, Scroll, SteeringWheel, TrafficSignal.
