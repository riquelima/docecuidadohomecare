import {
  LayoutDashboard, Users, UserCheck, Calendar, CreditCard, DollarSign, Bell, FileText,
  Wallet, Receipt, History, ShieldCheck, Settings, Palette, Landmark, ClipboardList,
  ClipboardPlus, ClipboardCheck, Briefcase, Activity, BarChart2, BarChart3, ChevronRight, TrendingUp,
  UserCog, HardDrive, FolderOpen, Stethoscope, CalendarCheck, FilePlus2, Layers, Users2, FileSignature, Library,
  Paperclip, Sparkles, Files, GraduationCap, Award,
} from 'lucide-react';

export const MENU_ICON_MAP = {
  LayoutDashboard, Users, UserCheck, Calendar, CreditCard, DollarSign, Bell, FileText,
  Wallet, Receipt, History, ShieldCheck, Settings, Palette, Landmark, ClipboardList, ClipboardPlus,
  ClipboardCheck, Briefcase, Activity, BarChart2, BarChart3, ChevronRight, TrendingUp,
  UserCog, HardDrive, FolderOpen, Stethoscope, CalendarCheck, FilePlus2, Layers, Users2, FileSignature, Library,
  Paperclip, Sparkles, Files, GraduationCap, Award,
};

export const resolveMenuIcon = (name) => MENU_ICON_MAP[name] ?? FileText;
