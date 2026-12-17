import { HugeiconsIcon } from "@hugeicons/react";
import type { ComponentProps } from "react";
import {
  Upload as UploadGlyph,
  Send as SendGlyph,
  Square as SquareGlyph,
  AiMagicIcon as SparklesGlyph,
  Plus as PlusGlyph,
  Pencil as PencilGlyph,
  Trash2 as Trash2Glyph,
  Headphones as HeadphonesGlyph,
  PhoneOff as PhoneOffGlyph,
  Play as PlayGlyph,
  Pause as PauseGlyph,
  AudioWave01Icon as AudioLinesGlyph,
  Ellipsis as EllipsisGlyph,
  ArrowUpRight as ArrowUpRightGlyph,
  Check as CheckGlyph,
  Archive as ArchiveGlyph,
  ArrowRight as ArrowRightGlyph,
  CalendarDays as CalendarDaysGlyph,
  TrendingUp as TrendingUpGlyph,
  TrendingDown as TrendingDownGlyph,
  AiBrain01Icon as BotGlyph,
  ArrowUp as ArrowUpGlyph,
  ArrowDown as ArrowDownGlyph,
  CheckCheck as CheckCheckGlyph,
  DashboardSquare01Icon as LayoutDashboardGlyph,
  LiveStreaming03Icon as RadioGlyph,
  Megaphone as MegaphoneGlyph,
  PhoneCall as PhoneCallGlyph,
  Building2 as Building2Glyph,
  Users as UsersGlyph,
  WheatIcon as WheatGlyph,
  ListChecks as ListChecksGlyph,
  ChartLineData01Icon as ChartNoAxesCombinedGlyph,
  Phone as PhoneGlyph,
  Bell as BellGlyph,
  Settings as SettingsGlyph,
  Search as SearchGlyph,
  ChevronRight as ChevronRightGlyph,
  ChevronsUpDown as ChevronsUpDownGlyph,
  Inbox as InboxGlyph,
  Columns3 as Columns3Glyph,
  Download as DownloadGlyph,
  ChevronLeft as ChevronLeftGlyph,
  XIcon as XIconGlyph,
  PanelLeftIcon as PanelLeftIconGlyph,
} from "@hugeicons/core-free-icons";
type Props = ComponentProps<typeof HugeiconsIcon>;
function icon(glyph: Props["icon"]) {
  return function Icon({ size = 18, ...props }: Omit<Props, "icon">) {
    return (
      <HugeiconsIcon icon={glyph} size={size} aria-hidden="true" {...props} />
    );
  };
}
export const Upload = icon(UploadGlyph);
export const Send = icon(SendGlyph);
export const Square = icon(SquareGlyph);
export const Sparkles = icon(SparklesGlyph);
export const Plus = icon(PlusGlyph);
export const Pencil = icon(PencilGlyph);
export const Trash2 = icon(Trash2Glyph);
export const Headphones = icon(HeadphonesGlyph);
export const PhoneOff = icon(PhoneOffGlyph);
export const Play = icon(PlayGlyph);
export const Pause = icon(PauseGlyph);
export const AudioLines = icon(AudioLinesGlyph);
export const Ellipsis = icon(EllipsisGlyph);
export const ArrowUpRight = icon(ArrowUpRightGlyph);
export const Check = icon(CheckGlyph);
export const Archive = icon(ArchiveGlyph);
export const ArrowRight = icon(ArrowRightGlyph);
export const CalendarDays = icon(CalendarDaysGlyph);
export const TrendingUp = icon(TrendingUpGlyph);
export const TrendingDown = icon(TrendingDownGlyph);
export const Bot = icon(BotGlyph);
export const ArrowUp = icon(ArrowUpGlyph);
export const ArrowDown = icon(ArrowDownGlyph);
export const CheckCheck = icon(CheckCheckGlyph);
export const LayoutDashboard = icon(LayoutDashboardGlyph);
export const Radio = icon(RadioGlyph);
export const Megaphone = icon(MegaphoneGlyph);
export const PhoneCall = icon(PhoneCallGlyph);
export const Building2 = icon(Building2Glyph);
export const Users = icon(UsersGlyph);
export const Wheat = icon(WheatGlyph);
export const ListChecks = icon(ListChecksGlyph);
export const ChartNoAxesCombined = icon(ChartNoAxesCombinedGlyph);
export const Phone = icon(PhoneGlyph);
export const Bell = icon(BellGlyph);
export const Settings = icon(SettingsGlyph);
export const Search = icon(SearchGlyph);
export const ChevronRight = icon(ChevronRightGlyph);
export const ChevronsUpDown = icon(ChevronsUpDownGlyph);
export const Inbox = icon(InboxGlyph);
export const Columns3 = icon(Columns3Glyph);
export const Download = icon(DownloadGlyph);
export const ChevronLeft = icon(ChevronLeftGlyph);
export const XIcon = icon(XIconGlyph);
export const PanelLeftIcon = icon(PanelLeftIconGlyph);
