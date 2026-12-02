import { type ComponentType } from 'react'
import * as Ph from '@phosphor-icons/react'
import type { Icon, IconProps } from '@phosphor-icons/react'
import {
  Accessibility as CarbonAccessibility,
  Add as CarbonAdd,
  AddAlt as CarbonAddAlt,
  AddFilled as CarbonAddFilled,
  Alarm as CarbonAlarm,
  ArrowDown as CarbonArrowDown,
  ArrowDownRight as CarbonArrowDownRight,
  ArrowRight as CarbonArrowRight,
  ArrowUp as CarbonArrowUp,
  Bookmark as CarbonBookmark,
  BookmarkFilled as CarbonBookmarkFilled,
  Building as CarbonBuilding,
  Bullhorn as CarbonBullhorn,
  Bus as CarbonBus,
  Calendar as CarbonCalendar,
  CalendarAdd as CarbonCalendarAdd,
  Car as CarbonCar,
  CaretDown as CarbonCaretDown,
  CaretLeft as CarbonCaretLeft,
  CaretRight as CarbonCaretRight,
  CaretUp as CarbonCaretUp,
  ChartBar as CarbonChartBar,
  ChartScatter as CarbonChartScatter,
  Chat as CarbonChat,
  Checkmark as CarbonCheckmark,
  CheckmarkFilled as CarbonCheckmarkFilled,
  CheckmarkOutline as CarbonCheckmarkOutline,
  CircleDash as CarbonCircleDash,
  Close as CarbonClose,
  CloseFilled as CarbonCloseFilled,
  Compass as CarbonCompass,
  Contrast as CarbonContrast,
  Copy as CarbonCopy,
  DeliveryTruck as CarbonDeliveryTruck,
  Document as CarbonDocument,
  DragVertical as CarbonDragVertical,
  Edit as CarbonEdit,
  ErrorOutline as CarbonErrorOutline,
  Filter as CarbonFilter,
  FilterFilled as CarbonFilterFilled,
  Flag as CarbonFlag,
  FlagFilled as CarbonFlagFilled,
  FolderOpen as CarbonFolderOpen,
  Grid as CarbonGrid,
  Hashtag as CarbonHashtag,
  Headset as CarbonHeadset,
  Help as CarbonHelp,
  HelpFilled as CarbonHelpFilled,
  Home as CarbonHome,
  Image as CarbonImage,
  Information as CarbonInformation,
  InformationFilled as CarbonInformationFilled,
  Launch as CarbonLaunch,
  Layers as CarbonLayers,
  List as CarbonList,
  Location as CarbonLocation,
  LocationFilled as CarbonLocationFilled,
  Logout as CarbonLogout,
  MagicWand as CarbonMagicWand,
  MagicWandFilled as CarbonMagicWandFilled,
  Misuse as CarbonMisuse,
  OverflowMenuHorizontal as CarbonOverflowMenuHorizontal,
  OverflowMenuVertical as CarbonOverflowMenuVertical,
  Pause as CarbonPause,
  PauseFilled as CarbonPauseFilled,
  Pin as CarbonPin,
  PinFilled as CarbonPinFilled,
  Play as CarbonPlay,
  PlayFilled as CarbonPlayFilled,
  Renew as CarbonRenew,
  Restaurant as CarbonRestaurant,
  Search as CarbonSearch,
  Send as CarbonSend,
  SendFilled as CarbonSendFilled,
  Settings as CarbonSettings,
  SettingsAdjust as CarbonSettingsAdjust,
  SidePanelOpen as CarbonSidePanelOpen,
  SidePanelOpenFilled as CarbonSidePanelOpenFilled,
  Store as CarbonStore,
  Subtract as CarbonSubtract,
  SubtractAlt as CarbonSubtractAlt,
  SubtractFilled as CarbonSubtractFilled,
  ThumbsDown as CarbonThumbsDown,
  ThumbsDownFilled as CarbonThumbsDownFilled,
  ThumbsUp as CarbonThumbsUp,
  ThumbsUpFilled as CarbonThumbsUpFilled,
  Time as CarbonTime,
  TimeFilled as CarbonTimeFilled,
  Tools as CarbonTools,
  TrafficCone as CarbonTrafficCone,
  TrashCan as CarbonTrashCan,
  UserFollow as CarbonUserFollow,
  Van as CarbonVan,
  Video as CarbonVideo,
  VideoFilled as CarbonVideoFilled,
  ViewOff as CarbonViewOff,
  ViewOffFilled as CarbonViewOffFilled,
  Warning as CarbonWarning,
  WarningFilled as CarbonWarningFilled,
} from '@carbon/icons-react'

/** The interface icons (owner, 2026-12-02): Carbon, IBM's icon set. Each is drawn on a 32 px grid with 2 px strokes, so at 16 px the line is exactly 1 px and sits on the pixel grid (at 32 px, 2 px): sharp where Phosphor looked cramped and Fluent too round. At 20 and 24 px the line is 1.25 and 1.5 px and softer, and under 16 px it is under 1 px: use 16 or 32 where it matters. Each export keeps Phosphor's name and props (`weight`, `size`, `className`), so a screen only changes its import. `fill` and `bold` use Carbon's filled version when the icon has one (a filled circle, square or shape of its own), else the regular one. An icon Carbon does not have is Phosphor's, as before. The mapping is in docs/design-system/icons.md. */
export type { Icon, IconProps, IconWeight } from '@phosphor-icons/react'
type Drawing = ComponentType<{ size?: number | string; className?: string; style?: React.CSSProperties }>
function make(_Fallback: Icon, regular: Drawing, filled?: Drawing): Icon {
  return (function CarbonIcon({ weight, size, color, className, style, ...rest }: IconProps) {
    const Draw = (weight === 'fill' || weight === 'bold') && filled ? filled : regular
    return <Draw {...(rest as object)} size={size ?? 16} className={className} style={color ? { color, ...style } : style} />
  }) as unknown as Icon
}

export const ArrowDown = make(Ph.ArrowDown, CarbonArrowDown)
export const ArrowRight = make(Ph.ArrowRight, CarbonArrowRight)
export const ArrowSquareOut = make(Ph.ArrowSquareOut, CarbonLaunch)
export const ArrowUp = make(Ph.ArrowUp, CarbonArrowUp)
export const ArrowsClockwise = make(Ph.ArrowsClockwise, CarbonRenew)
export const Barricade = make(Ph.Barricade, CarbonTrafficCone)
export const BookmarkSimple = make(Ph.BookmarkSimple, CarbonBookmark, CarbonBookmarkFilled)
export const Buildings = make(Ph.Buildings, CarbonBuilding)
export const Bus = make(Ph.Bus, CarbonBus)
export const Calendar = make(Ph.Calendar, CarbonCalendar)
export const CalendarBlank = make(Ph.CalendarBlank, CarbonCalendar)
export const CalendarCheck = make(Ph.CalendarCheck, CarbonCalendar)
export const CalendarDot = make(Ph.CalendarDot, CarbonCalendar)
export const CalendarDots = make(Ph.CalendarDots, CarbonCalendar)
export const CalendarPlus = make(Ph.CalendarPlus, CarbonCalendarAdd)
export const CalendarStar = make(Ph.CalendarStar, CarbonCalendar)
export const Car = make(Ph.Car, CarbonCar)
export const CarProfile = make(Ph.CarProfile, CarbonCar)
export const CarSimple = make(Ph.CarSimple, CarbonCar)
export const CaretDown = make(Ph.CaretDown, CarbonCaretDown)
export const CaretLeft = make(Ph.CaretLeft, CarbonCaretLeft)
export const CaretRight = make(Ph.CaretRight, CarbonCaretRight)
export const CaretUp = make(Ph.CaretUp, CarbonCaretUp)
export const ChartBar = make(Ph.ChartBar, CarbonChartBar)
export const ChartScatter = make(Ph.ChartScatter, CarbonChartScatter)
export const Chat = make(Ph.Chat, CarbonChat)
export const ChatCircle = make(Ph.ChatCircle, CarbonChat)
export const ChatCircleDots = make(Ph.ChatCircleDots, CarbonChat)
export const ChatCircleText = make(Ph.ChatCircleText, CarbonChat)
export const ChatText = make(Ph.ChatText, CarbonChat)
export const Check = make(Ph.Check, CarbonCheckmark, CarbonCheckmarkFilled)
export const CheckCircle = make(Ph.CheckCircle, CarbonCheckmarkOutline)
export const Circle = make(Ph.Circle, CarbonCircleDash)
export const CircleHalf = make(Ph.CircleHalf, CarbonContrast)
export const CircleNotch = make(Ph.CircleNotch, CarbonCircleDash)
export const ClipboardText = make(Ph.ClipboardText, CarbonCopy)
export const Clock = make(Ph.Clock, CarbonTime, CarbonTimeFilled)
export const Compass = make(Ph.Compass, CarbonCompass)
export const DotsSixVertical = make(Ph.DotsSixVertical, CarbonDragVertical)
export const DotsThree = make(Ph.DotsThree, CarbonOverflowMenuHorizontal)
export const DotsThreeVertical = make(Ph.DotsThreeVertical, CarbonOverflowMenuVertical)
export const EyeSlash = make(Ph.EyeSlash, CarbonViewOff, CarbonViewOffFilled)
export const FileText = make(Ph.FileText, CarbonDocument)
export const Flag = make(Ph.Flag, CarbonFlag, CarbonFlagFilled)
export const FolderOpen = make(Ph.FolderOpen, CarbonFolderOpen)
export const ForkKnife = make(Ph.ForkKnife, CarbonRestaurant)
export const FunnelSimple = make(Ph.FunnelSimple, CarbonFilter, CarbonFilterFilled)
export const GearSix = make(Ph.GearSix, CarbonSettings)
export const Hash = make(Ph.Hash, CarbonHashtag)
export const Headset = make(Ph.Headset, CarbonHeadset)
export const House = make(Ph.House, CarbonHome)
export const Image = make(Ph.Image, CarbonImage)
export const Info = make(Ph.Info, CarbonInformation, CarbonInformationFilled)
export const Jeep = make(Ph.Jeep, CarbonCar)
export const List = make(Ph.List, CarbonList)
export const MagnifyingGlass = make(Ph.MagnifyingGlass, CarbonSearch)
export const MapPin = make(Ph.MapPin, CarbonLocation, CarbonLocationFilled)
export const Megaphone = make(Ph.Megaphone, CarbonBullhorn)
export const Minus = make(Ph.Minus, CarbonSubtract, CarbonSubtractFilled)
export const MinusCircle = make(Ph.MinusCircle, CarbonSubtractAlt)
export const Motorcycle = make(Ph.Motorcycle, CarbonCar)
export const NotePencil = make(Ph.NotePencil, CarbonEdit)
export const PaperPlaneTilt = make(Ph.PaperPlaneTilt, CarbonSend, CarbonSendFilled)
export const Pause = make(Ph.Pause, CarbonPause, CarbonPauseFilled)
export const Play = make(Ph.Play, CarbonPlay, CarbonPlayFilled)
export const Plus = make(Ph.Plus, CarbonAdd, CarbonAddFilled)
export const PlusCircle = make(Ph.PlusCircle, CarbonAddAlt)
export const PoliceCar = make(Ph.PoliceCar, CarbonCar)
export const Prohibit = make(Ph.Prohibit, CarbonMisuse)
export const PushPin = make(Ph.PushPin, CarbonPin, CarbonPinFilled)
export const Question = make(Ph.Question, CarbonHelp, CarbonHelpFilled)
export const SidebarSimple = make(Ph.SidebarSimple, CarbonSidePanelOpen, CarbonSidePanelOpenFilled)
export const SignOut = make(Ph.SignOut, CarbonLogout)
export const Siren = make(Ph.Siren, CarbonAlarm)
export const SlidersHorizontal = make(Ph.SlidersHorizontal, CarbonSettingsAdjust)
export const Sparkle = make(Ph.Sparkle, CarbonMagicWand, CarbonMagicWandFilled)
export const SquaresFour = make(Ph.SquaresFour, CarbonGrid)
export const Stack = make(Ph.Stack, CarbonLayers)
export const StarFour = make(Ph.StarFour, CarbonMagicWand, CarbonMagicWandFilled)
export const Storefront = make(Ph.Storefront, CarbonStore)
export const ThumbsDown = make(Ph.ThumbsDown, CarbonThumbsDown, CarbonThumbsDownFilled)
export const ThumbsUp = make(Ph.ThumbsUp, CarbonThumbsUp, CarbonThumbsUpFilled)
export const Trash = make(Ph.Trash, CarbonTrashCan)
export const TrendDown = make(Ph.TrendDown, CarbonArrowDownRight)
export const Truck = make(Ph.Truck, CarbonDeliveryTruck)
export const UserCheck = make(Ph.UserCheck, CarbonUserFollow)
export const Van = make(Ph.Van, CarbonVan)
export const VideoCamera = make(Ph.VideoCamera, CarbonVideo, CarbonVideoFilled)
export const Warning = make(Ph.Warning, CarbonWarning, CarbonWarningFilled)
export const WarningCircle = make(Ph.WarningCircle, CarbonErrorOutline)
export const Wheelchair = make(Ph.Wheelchair, CarbonAccessibility)
export const Wrench = make(Ph.Wrench, CarbonTools)
export const X = make(Ph.X, CarbonClose, CarbonCloseFilled)
export const Garage = Ph.Garage // no Carbon version: Phosphor stays
export const LetterCircleP = Ph.LetterCircleP // no Carbon version: Phosphor stays
export const Scroll = Ph.Scroll // no Carbon version: Phosphor stays
export const SteeringWheel = Ph.SteeringWheel // no Carbon version: Phosphor stays
export const TrafficSignal = Ph.TrafficSignal // no Carbon version: Phosphor stays
