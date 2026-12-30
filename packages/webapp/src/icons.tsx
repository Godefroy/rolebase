// Find icons here:
// https://iconsax-react.pages.dev/
// https://react-icons.github.io/react-icons

import {
  Activity,
  Add,
  AddSquare,
  ArchiveBox,
  ArrangeHorizontalSquare,
  ArrowDown2,
  ArrowLeft2,
  ArrowRight,
  ArrowRight2,
  ArrowRotateLeft,
  ArrowRotateRight,
  ArrowSquareLeft,
  ArrowUp,
  ArrowUp2,
  Briefcase,
  Calendar,
  Calendar2,
  Chart2,
  Code,
  Coffee,
  Command,
  Copy,
  Diagram,
  DocumentText1,
  Edit2,
  EmojiHappy,
  ExportCurve,
  ExportSquare,
  Eye,
  EyeSlash,
  GalleryImport,
  Gift,
  HambergerMenu,
  IconProps,
  Import,
  ImportSquare,
  InfoCircle,
  Judge,
  Kanban,
  LanguageSquare,
  Link,
  Link2,
  Link21,
  Lock1,
  LogoutCurve,
  MagicStar,
  Magicpen,
  Maximize1,
  Maximize3,
  MedalStar,
  MessageQuestion,
  MessageText1,
  Moon,
  More,
  MouseCircle,
  Note1,
  Notification,
  Play,
  Profile,
  Profile2User,
  ProfileRemove,
  Receipt,
  Record,
  RecordCircle,
  RepeateMusic,
  Scissor,
  Send,
  Setting2,
  Share,
  Shuffle,
  SidebarLeft,
  SidebarRight,
  Sms,
  Sort,
  Star,
  Stop,
  Sun1,
  Task,
  TaskSquare,
  Trash,
  UserEdit,
  UserSquare,
  Video,
  Icon,
} from 'iconsax-react'
import React, { forwardRef } from 'react'
import { BsPinAngle, BsPinAngleFill } from 'react-icons/bs'
import { FaUsers } from 'react-icons/fa'
import { FiCheck, FiHelpCircle, FiMove } from 'react-icons/fi'
import { IoSearchOutline } from 'react-icons/io5'

// iconsax-react sets its default props with defaultProps, ignored by React 19:
// without them, icons have no color and stay invisible.
function withIconDefaults(IconComponent: Icon): Icon {
  const IconWithDefaults = forwardRef<SVGSVGElement, IconProps>(
    function IconWithDefaults(
      { variant = 'Linear', color = 'currentColor', size = '24', ...props },
      ref
    ) {
      return (
        <IconComponent
          ref={ref}
          variant={variant}
          color={color}
          size={size}
          {...props}
        />
      )
    }
  )
  IconWithDefaults.displayName = IconComponent.displayName
  return IconWithDefaults as Icon
}

export const AddIcon = withIconDefaults(Add)
export const ArchiveIcon = withIconDefaults(ArchiveBox)
export const ApiIcon = withIconDefaults(Code)
export const McpIcon = withIconDefaults(MagicStar)
export const BillingIcon = withIconDefaults(Receipt)
export const AppsIcon = withIconDefaults(ArrangeHorizontalSquare)
export const ArrowRightIcon = withIconDefaults(ArrowRight)
export const ArrowUpIcon = withIconDefaults(ArrowUp)
export const BackIcon = withIconDefaults(ArrowSquareLeft)
export const CancelIcon = withIconDefaults(ArrowRotateLeft)
export const CenterIcon = withIconDefaults(Maximize1)
export const CheckIcon = FiCheck
export const ChecklistIcon = withIconDefaults(Task)
export const ChevronDownIcon = withIconDefaults(ArrowDown2)
export const ChevronLeftIcon = withIconDefaults(ArrowLeft2)
export const ChevronRightIcon = withIconDefaults(ArrowRight2)
export const ChevronUpIcon = withIconDefaults(ArrowUp2)
export const CircleIcon = withIconDefaults(RecordCircle)
export const CircleLinkIcon = withIconDefaults(Link2)
export const CircleParentLinkIcon = withIconDefaults(Link)
export const CirclePick = withIconDefaults(MouseCircle)
export const CopyIcon = withIconDefaults(Copy)
export const CreateIcon = withIconDefaults(AddSquare)
export const CurrentMemberIcon = withIconDefaults(UserSquare)
export const DarkThemeIcon = withIconDefaults(Moon)
export const DecisionIcon = withIconDefaults(Judge)
export const DueDateIcon = withIconDefaults(Calendar)
export const DecisionsIcon = withIconDefaults(Judge)
export const DeleteIcon = withIconDefaults(Trash)
export const DownloadIcon = withIconDefaults(Import)
export const EditIcon = withIconDefaults(Edit2)
export const EmailIcon = withIconDefaults(Sms)
export const ExportCircleIcon = withIconDefaults(GalleryImport)
export const ExportIcon = withIconDefaults(ExportSquare)
export const FileIcon = withIconDefaults(DocumentText1)
export const HelpIcon = withIconDefaults(MessageQuestion)
export const HideIcon = withIconDefaults(EyeSlash)
export const ImportIcon = withIconDefaults(ImportSquare)
export const IndicatorsIcon = withIconDefaults(Diagram)
export const InfoTooltipIcon = FiHelpCircle
export const KanbanIcon = withIconDefaults(Kanban)
export const LanguageIcon = withIconDefaults(LanguageSquare)
export const LightThemeIcon = withIconDefaults(Sun1)
export const LinkIcon = withIconDefaults(Link21)
export const LogIcon = withIconDefaults(ArrowRotateLeft)
export const LogoutIcon = withIconDefaults(LogoutCurve)
export const LogsIcon = withIconDefaults(ArrowRotateLeft)
export const MagicIcon = withIconDefaults(Magicpen)
export const MarkUnreadIcon = withIconDefaults(EyeSlash)
export const MaximizeIcon = withIconDefaults(Maximize3)
export const MeetingAvatarIcon = FaUsers
export const MeetingIcon = withIconDefaults(Calendar2)
export const MeetingRecurringIcon = withIconDefaults(RepeateMusic)
export const MeetingsIcon = withIconDefaults(Calendar2)
export const MemberIcon = withIconDefaults(Profile)
export const MembersIcon = withIconDefaults(Profile2User)
export const MenuIcon = withIconDefaults(HambergerMenu)
export const MoreIcon = withIconDefaults(More)
export const MoveIcon = withIconDefaults(ArrowRight)
export const NewsIcon = withIconDefaults(Activity)
export const NoteIcon = withIconDefaults(Note1)
export const NotificationIcon = withIconDefaults(Notification)
export const OrgChartIcon = withIconDefaults(MouseCircle)
export const PanIcon = FiMove
export const PinIcon = BsPinAngle
export const PinnedIcon = BsPinAngleFill
export const PlayIcon = withIconDefaults(Play)
export const PollIcon = withIconDefaults(Chart2)
export const PrivacyIcon = withIconDefaults(Lock1)
export const RandomIcon = withIconDefaults(Shuffle)
export const ReactionIcon = withIconDefaults(EmojiHappy)
export const RemoveMemberIcon = withIconDefaults(ProfileRemove)
export const RestoreIcon = withIconDefaults(ArchiveBox)
export const RoleIcon = withIconDefaults(Record)
export const RotateLeftIcon = withIconDefaults(ArrowRotateLeft)
export const RotateRightIcon = withIconDefaults(ArrowRotateRight)
export const SeparateIcon = withIconDefaults(Scissor)
export const SearchIcon = (props: IconProps) => (
  <IoSearchOutline size={props.size || 24} />
)
export const SendIcon = withIconDefaults(Send)
export const SettingsIcon = withIconDefaults(Setting2)
export const SidebarLeftIcon = withIconDefaults(SidebarLeft)
export const SidebarRightIcon = withIconDefaults(SidebarRight)
export const ShareIcon = withIconDefaults(Share)
export const ShortcutsIcon = withIconDefaults(Command)
export const ShowIcon = withIconDefaults(Eye)
export const SortIcon = withIconDefaults(Sort)
export const StopIcon = withIconDefaults(Stop)
export const SubscriptionIcon = withIconDefaults(Star)
export const SubscriptionPlanBusiness = withIconDefaults(Briefcase)
export const SubscriptionPlanFree = withIconDefaults(Gift)
export const SubscriptionPlanStartup = withIconDefaults(Coffee)
export const TaskIcon = withIconDefaults(TaskSquare)
export const TasksIcon = withIconDefaults(TaskSquare)
export const TasksListIcon = withIconDefaults(Task)
export const ThreadIcon = withIconDefaults(MessageText1)
export const ThreadsIcon = withIconDefaults(MessageText1)
export const UploadIcon = withIconDefaults(ExportCurve)
export const UserInfoIcon = withIconDefaults(UserEdit)
export const VacantCircle = withIconDefaults(InfoCircle)
export const VisioIcon = withIconDefaults(Video)
export const SuperAdminIcon = withIconDefaults(MedalStar)
