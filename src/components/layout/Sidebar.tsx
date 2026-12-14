import React from 'react';
import {
  X,
  Bell,
  BookOpen,
  ShieldCheck,
  History,
  LogOut,
  ChevronRight,
  FileText,
  Activity,
  Heart,
  Baby,
  Users,
  Stethoscope,
  ShieldAlert,
  RefreshCw,
  Database,
  Trash2,
  Droplets,
  Scale,
  HelpCircle,
  Lock,
  User,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHealthData } from '../../context/HealthDataContext';
import { useNotifications } from '../../context/NotificationContext';
import { CURRENT_SYSTEM_VERSION } from '../../constants/version';
import { calculateBPCategory, calculateGlucoseStatus, parseDateToMs, formatDateLabel } from '../../lib/medicalCalculations';
import { resolveBMIDisplay } from '../../lib/bmiDisplay';
import { GLUCOSE_SERIES_META, normalizeGlucoseType, BP_CONDITION_META, normalizeBPCondition } from '../../lib/chartSeries';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { Modal } from '../common/Modal';

// One navigation group for the big-screen rail (the 6 category groups
// from App.tsx). Only the rail variant renders these; the phone drawer
// keeps its existing section shortcuts unchanged.
export interface SidebarNavGroup {
  id: string;
  nameMm: string;
  tabs: { id: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[];
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  // v2.4.26: 'drawer' = phone slide-over (unchanged); 'rail' = the same
  // content as a persistent left column on big screens. App renders
  // exactly ONE variant at a time (single mount — never both).
  variant?: 'drawer' | 'rail';
  navGroups?: SidebarNavGroup[];
  activeTab?: string;
  onOpenNotifications: () => void;
  onOpenUserGuide: () => void;
  onOpenPrivacyPolicy: () => void;
  onOpenVersionHistory: () => void;
  onOpenPassportModal: () => void;
  onOpenDataBackup?: () => void;
  onOpenDeleteAccount?: () => void;
  onOpenChangePassword?: () => void;
  onOpenProfileEdit?: () => void;
  onManualCheckVersion?: () => void;
  setActiveTab: (tab: string) => void;
  setCategoryGroup: (group: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  variant = 'drawer',
  navGroups,
  activeTab,
  onOpenNotifications,
  onOpenUserGuide,
  onOpenPrivacyPolicy,
  onOpenVersionHistory,
  onOpenPassportModal,
  onOpenDataBackup,
  onOpenDeleteAccount,
  onOpenChangePassword,
  onOpenProfileEdit,
  onManualCheckVersion,
  setActiveTab,
  setCategoryGroup
}) => {
  const { profile, logout, currentUser, isAdmin } = useAuth();
  // Logout confirm (v2.4.16, A-L5): the native confirm() was replaced by
  // the app's own Modal so the confirm looks and behaves like the rest
  // of the app (and works the same on every browser).
  const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);
  // Change Password only works for email/password accounts — accounts
  // created with Google before v2.4.12 have no password until one is set
  // via "forgot password".
  const isPasswordUser = currentUser?.providerData?.some((p) => p.providerId === 'password') ?? false;
  const isRail = variant === 'rail';
  const {
    selectedPatient, selectedFamilyMember, selectedFamilyMemberId, setSelectedFamilyMemberId,
    familyMembers,
    ownBPRecords, ownGlucoseRecords, ownBMIRecords,
    allBPRecords, allGlucoseRecords, allBMIRecords,
    dataLoading,
  } = useHealthData();
  const { unreadCount } = useNotifications();

  // WHOSE vitals does this card show? (v2.4.15) Exactly one definite
  // person — never a pooled "newest of everyone" presented as one
  // person's summary. The old code took sortByDateDesc(bpRecords)[0]
  // where bpRecords for an admin with NO patient selected was ALL users'
  // records pooled, while the header showed the admin's own name.
  //   admin + patient selected -> that patient only ('အသုံးပြုသူ')
  //   family member selected  -> that member only ('မိသားစုဝင်')
  //   anything else           -> the signed-in user's own records only
  //     (covers admin with no patient selected AND family 'all' view)
  const isPatientView = isAdmin && !!selectedPatient;
  const isMemberView = !isAdmin && !!selectedFamilyMember;

  const summaryBP = isPatientView
    ? allBPRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allBPRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownBPRecords;
  const summaryGlu = isPatientView
    ? allGlucoseRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allGlucoseRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownGlucoseRecords;
  const summaryBMI = isPatientView
    ? allBMIRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allBMIRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownBMIRecords;

  const summaryName = isPatientView
    ? selectedPatient!.displayName
    : isMemberView
      ? selectedFamilyMember!.name
      : (profile?.displayName || 'အသုံးပြုသူ');
  // Second header line: the patient's email, the member's relationship,
  // or the signed-in user's own email. In family 'all' view the card shows
  // the signed-in user's OWN records (v2.4.15), so it is labelled
  // "ကိုယ်တိုင်" (v2.4.16, D-L2) — otherwise it reads as if the pooled
  // family view were one person's summary.
  const summarySubline = isPatientView
    ? (selectedPatient!.email || '')
    : isMemberView
      ? `မိသားစုဝင် • ${selectedFamilyMember!.relationship}`
      : selectedFamilyMemberId === 'all'
        ? `ကိုယ်တိုင် • ${profile?.email || currentUser?.email || ''}`
        : (profile?.email || currentUser?.email || '');
  const summaryRoleLabel = isPatientView ? 'အသုံးပြုသူ' : isMemberView ? 'မိသားစုဝင်' : null;
  const targetAge = isPatientView
    ? selectedPatient!.age
    : isMemberView
      ? selectedFamilyMember!.age
      : profile?.age;
  const targetConditions = isPatientView
    ? selectedPatient!.chronicConditions
    : isMemberView
      ? selectedFamilyMember!.chronicConditions
      : profile?.chronicConditions;
  const isPregnant = targetConditions?.includes('ကိုယ်ဝန်ဆောင်') ?? false;

  // Compute real health status summary from the SUMMARY PERSON's latest
  // records only. Firestore returns no ordering, so sort a copy by date
  // (newest first) before taking [0] — otherwise the "latest" reading
  // can be a stale one.
  const sortByDateDesc = <T extends { date?: string; timestamp?: string; createdAt?: string }>(arr: T[]): T[] =>
    [...arr].sort((a, b) => parseDateToMs(b.date || b.timestamp || b.createdAt) - parseDateToMs(a.date || a.timestamp || a.createdAt));

  const latestBP = sortByDateDesc(summaryBP)[0] ?? null;
  const latestGlu = sortByDateDesc(summaryGlu)[0] ?? null;
  const latestBMI = sortByDateDesc(summaryBMI)[0] ?? null;

  const bpEval = latestBP ? calculateBPCategory(latestBP.systolic, latestBP.diastolic, targetAge, isPregnant) : null;
  // No fabricated fallback: a record with no glucose value has no status.
  const latestGluValue = latestGlu?.glucoseValue ?? latestGlu?.value ?? null;
  const gluEval = latestGluValue != null ? calculateGlucoseStatus(latestGluValue, latestGlu.timing || latestGlu.type || 'fasting', targetAge ?? undefined) : null;
  // v2.4.19: the summary BMI falls back to the summary person's profile
  // height/weight when they have no BMI record — a record always wins.
  // A family member carries no height/weight, so a member view has no
  // profile fallback (never borrow the owner's profile). The resolved
  // value is labelled "Profile အရ" and never carries a measurement date.
  const bmiProfile = isMemberView
    ? { weightKg: undefined as number | undefined, heightCm: undefined as number | undefined }
    : isPatientView
      ? { weightKg: selectedPatient!.weightKg, heightCm: selectedPatient!.heightCm }
      : { weightKg: profile?.weightKg, heightCm: profile?.heightCm };
  const bmiResolved = resolveBMIDisplay({
    record: latestBMI,
    profileWeightKg: bmiProfile.weightKg ?? null,
    profileHeightCm: bmiProfile.heightCm ?? null,
    age: targetAge,
  });
  const bmiEval = bmiResolved?.eval ?? null;

  const hasAnyRecords = Boolean(latestBP || latestGlu || latestBMI);

  // Plain-language status words (v2.4.15): the medical category is kept
  // in parentheses, but the words a user reads first are plain — never
  // jargon alone. Each row also shows the measurement date.
  const plainBPStatus = (category: string): string => {
    switch (category) {
      case 'normal': return 'ပုံမှန်ပါ';
      case 'elevated': return 'အနည်းငယ် မြင့်နေပါတယ်';
      case 'stage1': return 'အနည်းငယ် မြင့်နေပါတယ်';
      case 'stage2': return 'တော်တော် မြင့်နေပါတယ်';
      case 'crisis': return 'အရမ်း မြင့်နေပါတယ် — ဆရာဝန်နှင့် အမြန်ပြပါ';
      default: return 'စစ်ဆေးရန် လိုပါတယ်';
    }
  };
  const plainGluStatus = (status: string): string => {
    switch (status) {
      case 'normal': return 'ပုံမှန်ပါ';
      case 'pre_diabetic': return 'ပုံမှန်ထက် အနည်းငယ် မြင့်နေပါတယ်';
      case 'high': return 'မြင့်နေပါတယ်';
      case 'critical': return 'အလွန်မြင့်နေပါတယ် — ဆရာဝန်နှင့် အမြန်ပြပါ';
      case 'low': return 'နည်းနေပါတယ်';
      default: return 'စစ်ဆေးရန် လိုပါတယ်';
    }
  };
  const plainBMIStatus = (category: string): string => {
    switch (category) {
      case 'underweight': return 'ပိန်လွန်းနေပါတယ်';
      case 'normal': return 'ပုံမှန်ပါ';
      case 'overweight': return 'အလေးချိန် အနည်းငယ် များနေပါတယ်';
      case 'obese1': return 'အလေးချိန် များနေပါတယ်';
      case 'obese2': return 'အလေးချိန် အရမ်း များနေပါတယ်';
      default: return 'စစ်ဆေးရန် လိုပါတယ်';
    }
  };
  // Medical label in parentheses only when it adds information (never
  // for a plain "normal" row, where the plain words already say it all).
  // Children: adult cut-offs do not apply, so show the guard label itself
  // ("ကလေး/ဆယ်ကျော်သက် ... ဆရာဝန်နှင့် စစ်ဆေးရန်") instead of "ပုံမှန်ပါ".
  const statusWithLabel = (plain: string, labelMm: string | undefined, isNormal: boolean, isPediatric?: boolean): string =>
    isPediatric
      ? (labelMm || plain)
      : (!isNormal && labelMm && labelMm !== plain) ? `${plain} (${labelMm})` : plain;
  // A measurement date is shown only when the record actually HAS one —
  // the old code fell back to createdAt (the entry date), presenting it
  // as if the measurement happened then (v2.4.16, D-M3).
  const recordDate = (r: { date?: string; timestamp?: string; createdAt?: string }): string => {
    const d = r.date || r.timestamp;
    return d ? formatDateLabel(d).date : 'ရက်စွဲ မရှိပါ';
  };
  // v2.4.17: summary rows show WHEN + under WHAT condition the latest
  // reading was taken (same labels as Trends). A legacy condition holding
  // an old BP category shows 'အခြေအနေ မသိပါ' — never invent one.
  const recordDateTime = (r: { date?: string; timestamp?: string }): { date: string; time: string } => {
    const d = r.date || r.timestamp;
    return d ? formatDateLabel(d) : { date: 'ရက်စွဲ မရှိပါ', time: '' };
  };
  const dateTimeLabel = (r: { date?: string; timestamp?: string }): string => {
    const dt = recordDateTime(r);
    return dt.time ? `${dt.date} · ${dt.time}` : dt.date;
  };
  const bpConditionLabel = (condition?: string | null): string =>
    BP_CONDITION_META[normalizeBPCondition(condition)].labelMm;
  const glucoseSeriesLabel = (type?: string | null): string =>
    GLUCOSE_SERIES_META[normalizeGlucoseType(type)].labelMm;

  // Open one metric's module for the SAME person the card shows: the
  // person selection (patient / family member / self) is already set in
  // context, so navigating to the tab lands on that person's data.
  const openMetricTab = (tab: 'bp' | 'sugar' | 'bmi') => {
    setActiveTab(tab);
    setCategoryGroup('records');
    onClose();
  };

  return (
    <>
      {!isRail && isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs" onClick={onClose} />
      )}

      <div className={isRail
        ? 'h-full min-h-0 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden'
        : `fixed top-0 left-0 z-50 h-full w-68 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full min-h-0">
          {/* Header */}
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">မီနူး</h3>
            {!isRail && (
              <button onClick={onClose} className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer" aria-label="ပိတ်မည်">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Profile & Dynamic Summary — the header AND the card always
              show the SAME person (the summary person: patient / family
              member / self). The old code showed the admin's own name
              here while the card below showed a pooled stranger's vitals. */}
          <div className="p-3 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-sm">
                {summaryName?.charAt(0) || 'U'}
              </div>
              <div className="truncate min-w-0">
                <p className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                  <span className="truncate">{summaryName}</span>
                  {summaryRoleLabel && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-extrabold">{summaryRoleLabel}</span>
                  )}
                </p>
                <p className="text-xs text-slate-500 truncate">{summarySubline}</p>
              </div>
            </div>
            
            {/* Real computed health summary card — one clear line per
                metric: plain-language status + measurement date, and each
                row is tappable to open that person's module view. */}
            {/* Rail: latest values live in the right context rail, so
                the summary card hides here and the family switcher +
                module navigation get the room. Drawer keeps it. */}
            {!isRail && (
            <div className="bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
               <div className="flex items-center justify-between gap-2">
                 <p className="text-[11px] font-bold text-slate-500">ကျန်းမာရေးအခြေနေ အကျဉ်း</p>
               </div>
               <p className="text-[11px] text-slate-400 font-semibold">{summaryName} ၏ နောက်ဆုံး တိုင်းတာချက်များ</p>
               
               {dataLoading ? (
                 <p className="text-xs text-slate-400 font-semibold italic">တင်နေသည်…</p>
               ) : !hasAnyRecords ? (
                 <p className="text-xs text-slate-400 font-semibold italic">{summaryName} အတွက် မှတ်တမ်း မရှိသေးပါ</p>
               ) : (
                 <div className="space-y-1 text-xs">
                   {latestBP && bpEval && (
                     <button onClick={() => openMetricTab('bp')} className="w-full text-left p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                       <span className="flex items-center justify-between text-[11px]">
                         <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                           <span className={`w-2 h-2 rounded-full ${
                             bpEval.category === 'normal' ? 'bg-emerald-500' :
                             bpEval.category === 'elevated' ? 'bg-yellow-500' :
                             bpEval.category === 'stage1' ? 'bg-amber-500' :
                             bpEval.category === 'stage2' ? 'bg-rose-500' :
                             bpEval.category === 'crisis' ? 'bg-red-700' : 'bg-slate-400'
                           }`} />
                           <span>သွေးပေါင်: {latestBP.systolic}/{latestBP.diastolic}</span>
                         </span>
                         <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                       </span>
                       <span className={`block text-[11px] font-bold mt-0.5 pl-3.5 ${bpEval.color}`}>
                         {statusWithLabel(plainBPStatus(bpEval.category), bpEval.labelMm, bpEval.category === 'normal', bpEval.isPediatric)}
                       </span>
                       <span className="block text-[10px] text-slate-400 font-semibold pl-3.5">တိုင်းတာတဲ့နေ့: {dateTimeLabel(latestBP)} · {bpConditionLabel(latestBP.condition)}</span>
                     </button>
                   )}

                   {latestGlu && (
                     <button onClick={() => openMetricTab('sugar')} className="w-full text-left p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                       <span className="flex items-center justify-between text-[11px]">
                         <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                           <span className={`w-2 h-2 rounded-full ${
                             gluEval?.status === 'normal' ? 'bg-emerald-500' :
                             gluEval?.status === 'pre_diabetic' ? 'bg-amber-500' :
                             gluEval?.status === 'low' ? 'bg-blue-500' : 'bg-rose-500'
                           }`} />
                           <span>သွေးချို: {latestGluValue ?? '—'} {normalizeGlucoseType(latestGlu.type || latestGlu.timing) === 'hba1c' ? '%' : 'mg/dL'}</span>
                         </span>
                         <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                       </span>
                       {gluEval ? (
                         <span className={`block text-[11px] font-bold mt-0.5 pl-3.5 ${gluEval.color}`}>
                           {statusWithLabel(plainGluStatus(gluEval.status), gluEval.labelMm, gluEval.status === 'normal')}
                         </span>
                       ) : (
                         <span className="block text-[11px] font-bold mt-0.5 pl-3.5 text-slate-400">—</span>
                       )}
                       <span className="block text-[10px] text-slate-400 font-semibold pl-3.5">တိုင်းတာတဲ့နေ့: {dateTimeLabel(latestGlu)} · {glucoseSeriesLabel(latestGlu.type || latestGlu.timing)}</span>
                     </button>
                   )}

                   {bmiResolved && bmiEval && (
                     <button onClick={() => openMetricTab('bmi')} className="w-full text-left p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                       <span className="flex items-center justify-between text-[11px]">
                         <span className="flex items-center gap-1.5 text-slate-700 font-bold">
                           <span className={`w-2 h-2 rounded-full ${
                             bmiEval.category === 'normal' ? 'bg-emerald-500' :
                             bmiEval.category === 'underweight' ? 'bg-blue-500' :
                             bmiEval.category === 'overweight' ? 'bg-amber-500' : 'bg-rose-500'
                           }`} />
                           <span>BMI: {bmiResolved.record ? bmiResolved.record.bmi : bmiResolved.eval.bmi}</span>
                         </span>
                         <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                       </span>
                       <span className={`block text-[11px] font-bold mt-0.5 pl-3.5 ${bmiEval.color}`}>
                         {statusWithLabel(plainBMIStatus(bmiEval.category), bmiEval.labelMm, bmiEval.category === 'normal', bmiEval.isPediatric)}
                       </span>
                       {bmiResolved.record ? (
                         <span className="block text-[10px] text-slate-400 font-semibold pl-3.5">တိုင်းတာတဲ့နေ့: {recordDate(bmiResolved.record)}</span>
                       ) : (
                         <span className="block text-[10px] text-slate-400 font-semibold pl-3.5">Profile အရ တွက်ချက်ထားသည်</span>
                       )}
                     </button>
                   )}
                 </div>
               )}
            </div>
            )}
          </div>

          {/* Menu Items — grouped under small section headers (v2.4.15)
              so the list reads as 3 groups, not ~13 loose items. No item
              was removed and no onClick behaviour changed. */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
            {/* v2.4.26 rail only: family switcher — whose records the
                centre column shows must be switchable and unmissable
                without opening a drawer. Same selection state as the
                family tab and the phone switcher modal
                (selectedFamilyMemberId: 'self' / 'all' / member id).
                Doctors never see family UI here. */}
            {isRail && !isAdmin && (
              <div className="pb-2">
                <p className="px-3 pt-2 pb-1 text-[10px] font-extrabold tracking-wide text-slate-400">ကြည့်ရှုမည့် သူ</p>
                {[
                  { id: 'self', name: profile?.displayName || 'ကိုယ်တိုင်', sub: 'ကိုယ်တိုင် (မိမိ)' },
                  ...(familyMembers.length > 0
                    ? [{ id: 'all', name: 'အားလုံး', sub: `ကိုယ်တိုင် + မိသားစုဝင် ${familyMembers.length} ဦး` }]
                    : []),
                  ...familyMembers.map(m => ({
                    id: m.id,
                    name: m.name,
                    sub: `${m.relationship || 'မိသားစုဝင်'}${m.age ? ` • ${m.age} နှစ်` : ''}`,
                  })),
                ].map(person => {
                  const isCurrent = (selectedFamilyMemberId ?? 'self') === person.id;
                  return (
                    <button
                      key={person.id}
                      onClick={() => setSelectedFamilyMemberId(person.id)}
                      aria-pressed={isCurrent}
                      className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left cursor-pointer transition-colors ${
                        isCurrent ? 'bg-emerald-50 border border-emerald-300' : 'border border-transparent hover:bg-slate-100'
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 ${isCurrent ? 'bg-emerald-600' : 'bg-slate-400'}`}>
                        {person.name?.charAt(0) || 'U'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-slate-900 truncate">{person.name}</span>
                        <span className="block text-[11px] text-slate-500 truncate">{person.sub}</span>
                      </span>
                      {isCurrent && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
                <button
                  onClick={() => { setActiveTab('family'); setCategoryGroup('family'); }}
                  className="w-full mt-1 px-3 py-1.5 text-left text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  မိသားစုဝင်များ စီမံမည် →
                </button>
              </div>
            )}

            {/* v2.4.26 rail only: grouped module navigation (all 6
                category groups). The tab strip above the centre stays
                the in-group one-tap switcher; this rail is the
                cross-group path that replaces the drawer. */}
            {isRail && navGroups && navGroups.length > 0 && (
              <div className="border-t border-slate-100 pb-2">
                <p className="px-3 pt-2 pb-1 text-[10px] font-extrabold tracking-wide text-slate-400">မော်ဂျူးများ</p>
                {navGroups.map(group => (
                  <div key={group.id} className="mb-1">
                    <p className="px-3 pt-1.5 pb-0.5 text-[11px] font-extrabold text-slate-500">{group.nameMm}</p>
                    {group.tabs.map(tab => {
                      const TabIcon = tab.icon;
                      const isActive = tab.id === activeTab;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => { setActiveTab(tab.id); setCategoryGroup(group.id); }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                            isActive ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <TabIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
                          <span className="min-w-0 flex-1 text-[13px] font-bold truncate">{tab.label}</span>
                          {tab.badge !== undefined && tab.badge > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shrink-0">{tab.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            <p className="px-3 pt-2 pb-1 text-[10px] font-extrabold tracking-wide text-slate-400">လုပ်ဆောင်ချက်များ</p>
            <MenuItem icon={FileText} label="ဆေးခန်းပြရန် PDF ထုတ်မည်" onClick={() => { onOpenPassportModal(); onClose(); }} />
            <MenuItem icon={Bell} label="သတိပေးချက်များ" badge={unreadCount} onClick={() => { onOpenNotifications(); onClose(); }} />
            
            {onOpenDataBackup && (
              <MenuItem 
                icon={Database} 
                label="ဒေတာ ထုတ်ယူ / ပြန်သွင်းမည်" 
                onClick={() => { onOpenDataBackup(); onClose(); }} 
              />
            )}

            {/* Rail: the grouped module navigation above replaces these
                section shortcuts; the drawer keeps them unchanged. */}
            {!isRail && (
            <div className="border-t border-slate-100 my-2 pt-2">
                <p className="px-3 pb-1 text-[10px] font-extrabold tracking-wide text-slate-400">ကျန်းမာရေး အပိုင်းများ</p>
                {/* v2.4.18: family members are their OWN section now
                    (non-admins only — admins have the full user directory).
                    Badge shows the member count; MenuItem hides a 0 badge. */}
                {!isAdmin && (
                  <MenuItem icon={Users} label="မိသားစုဝင်များ" badge={familyMembers.length} onClick={() => { setActiveTab('family'); setCategoryGroup('family'); onClose(); }} />
                )}
                <MenuItem icon={Activity} label="ကျန်းမာရေး မှတ်တမ်းများ" onClick={() => { setActiveTab('trends'); setCategoryGroup('records'); onClose(); }} />
                <MenuItem icon={BookOpen} label="သိမှတ်ဖွယ်ရာများ" onClick={() => { setActiveTab('home_testing_guide'); setCategoryGroup('knowledge'); onClose(); }} />
                <MenuItem icon={Users} label="အထူး ဂရုစိုက်ပေးရန် လိုသူများ" onClick={() => { setActiveTab('special_needs'); setCategoryGroup('family_care'); onClose(); }} />
                <MenuItem icon={Stethoscope} label="အထူးကုနှင့် ကုထုံးများ" onClick={() => { setActiveTab('physio'); setCategoryGroup('specialty'); onClose(); }} />
                <MenuItem icon={ShieldAlert} label="အရေးပေါ်နှင့် ကာကွယ်ရေး" onClick={() => { setActiveTab('firstaid'); setCategoryGroup('emergency'); onClose(); }} />
            </div>
            )}
            
            <div className="border-t border-slate-100 my-2 pt-2">
                <p className="px-3 pb-1 text-[10px] font-extrabold tracking-wide text-slate-400">အကောင့်နှင့် စနစ်</p>
                <MenuItem icon={HelpCircle} label="အသုံးပြုနည်း" onClick={() => { onOpenUserGuide(); onClose(); }} />
                {onOpenProfileEdit && (
                  <MenuItem icon={User} label="ကိုယ်ရေးအချက်အလက် ပြင်ဆင်မည်" onClick={() => { onOpenProfileEdit(); onClose(); }} />
                )}
                {isPasswordUser && onOpenChangePassword && (
                  <MenuItem icon={Lock} label="စကားဝှက် ပြောင်းမည်" onClick={() => { onOpenChangePassword(); onClose(); }} />
                )}
                <MenuItem icon={ShieldCheck} label="မူဝါဒ & ဒေတာလုံခြုံရေး" onClick={() => { onOpenPrivacyPolicy(); onClose(); }} />
                
                {onManualCheckVersion && (
                  <button 
                    onClick={() => { onManualCheckVersion(); onClose(); }} 
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-emerald-50 text-emerald-900 cursor-pointer font-bold text-sm my-1 bg-emerald-50/50 border border-emerald-100/80 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <RefreshCw className="w-5 h-5 text-emerald-600" />
                      <span>စနစ်ဗားရှင်း စစ်ဆေးမည်</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold font-mono">
                      စစ်ဆေးမည်
                    </span>
                  </button>
                )}

                <button 
                  onClick={() => { onOpenVersionHistory(); onClose(); }} 
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <History className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold text-sm">ဗားရှင်း မှတ်တမ်း</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold font-mono">
                      {CURRENT_SYSTEM_VERSION}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </button>
            </div>

            {onOpenDeleteAccount && (
              <div className="border-t border-slate-100 my-2 pt-2">
                <button
                  onClick={() => { onOpenDeleteAccount(); onClose(); }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer font-bold text-xs transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>အကောင့်နှင့် ဒေတာအားလုံး ဖျက်မည်</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 space-y-2">
            <PWAInstallButton className="w-full justify-center" />
            <button onClick={() => setShowLogoutConfirm(true)} className="w-full flex items-center gap-3 p-2 rounded-xl text-rose-600 hover:bg-rose-50 font-bold cursor-pointer">
              <LogOut className="w-5 h-5" />
              အကောင့်ထွက်မည်
            </button>
          </div>
        </div>
      </div>

      {/* Logout confirmation (v2.4.16, A-L5) */}
      <Modal isOpen={showLogoutConfirm} onClose={() => setShowLogoutConfirm(false)} title="အကောင့်ထွက်မည်" size="sm">
        <p className="text-sm text-slate-700 leading-relaxed">အကောင့်ထွက်မှာ သေချာပါသလား? ထွက်လိုက်ရင် ဒီစက်ပေါ်က အကောင့်ထဲ ပြန်ဝင်ရပါမယ်။</p>
        <div className="flex gap-2 justify-end mt-5">
          <button onClick={() => setShowLogoutConfirm(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer">မထွက်သေးပါ</button>
          <button onClick={() => { setShowLogoutConfirm(false); logout(); }} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-sm cursor-pointer">အကောင့်ထွက်မည်</button>
        </div>
      </Modal>
    </>
  );
};

const MenuItem = ({ icon: Icon, label, badge, onClick }: any) => (
  <button onClick={onClick} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer">
    <div className="flex items-center gap-3">
      <Icon className="w-5 h-5 text-emerald-600" />
      <span className="font-bold text-sm">{label}</span>
    </div>
    <div className="flex items-center gap-1.5">
      {badge !== undefined && badge > 0 && (
        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
          {badge}
        </span>
      )}
      <ChevronRight className="w-4 h-4 text-slate-300" />
    </div>
  </button>
);
