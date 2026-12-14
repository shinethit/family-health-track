import React from 'react';
import { BellRing, CalendarClock, ChevronRight, MessageSquareHeart, Pill, Syringe } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHealthData } from '../../context/HealthDataContext';
import { useNotifications } from '../../context/NotificationContext';
import { parseDateToMs, formatDateLabel } from '../../lib/medicalCalculations';

// v2.4.26 — big-screen context rail (right column at >=1280px).
//
// Context only, never primary data entry: alerts, the latest values of
// the SAME person the centre column shows (labelled with name + date),
// the latest doctor advice, and what is coming up (today's medicines,
// vaccine due dates, active reminders). At tablet width (768–1279) the
// same component renders as a slim alert strip above the centre column
// so nothing is lost when the right rail folds away.
//
// Whose values? Exactly one definite person, the same rule the Sidebar
// summary uses (v2.4.15): the selected user for a doctor, the selected
// family member, otherwise the signed-in user's own records. Never a
// pooled "newest of everyone" presented as one person's latest.

interface RightRailProps {
  variant: 'strip' | 'rail';
  onNavigateTab: (tab: string) => void;
  onOpenNotifications: () => void;
}

const sortByDateDesc = <T extends { date?: string; timestamp?: string; createdAt?: string }>(arr: T[]): T[] =>
  [...arr].sort((a, b) => parseDateToMs(b.date || b.timestamp || b.createdAt) - parseDateToMs(a.date || a.timestamp || a.createdAt));

export const RightRail: React.FC<RightRailProps> = ({ variant, onNavigateTab, onOpenNotifications }) => {
  const { profile, isAdmin } = useAuth();
  const {
    selectedPatient, selectedFamilyMember,
    ownBPRecords, ownGlucoseRecords, ownBMIRecords,
    allBPRecords, allGlucoseRecords, allBMIRecords,
    medications, vaccineRecords, doctorAdvices, doctorQuestions,
  } = useHealthData();
  const { notifications, unreadCount, customReminders } = useNotifications();

  const isPatientView = isAdmin && !!selectedPatient;
  const isMemberView = !isAdmin && !!selectedFamilyMember;

  const personBP = isPatientView
    ? allBPRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allBPRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownBPRecords;
  const personGlu = isPatientView
    ? allGlucoseRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allGlucoseRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownGlucoseRecords;
  const personBMI = isPatientView
    ? allBMIRecords.filter(r => r.userId === selectedPatient!.id || (!r.userId && !!selectedPatient!.email && r.patientEmail === selectedPatient!.email))
    : isMemberView
      ? allBMIRecords.filter(r => r.userId === selectedFamilyMember!.id)
      : ownBMIRecords;

  const personName = isPatientView
    ? selectedPatient!.displayName
    : isMemberView
      ? selectedFamilyMember!.name
      : (profile?.displayName || 'ကိုယ်တိုင်');

  const latestBP = sortByDateDesc(personBP)[0] ?? null;
  const latestGlu = sortByDateDesc(personGlu)[0] ?? null;
  const latestBMI = sortByDateDesc(personBMI)[0] ?? null;
  const latestGluValue = latestGlu?.glucoseValue ?? latestGlu?.value ?? null;

  const unreadAlerts = notifications.filter(n => !n.read).slice(0, 3);
  const pendingQuestions = doctorQuestions.filter(q => q.status === 'pending').length;
  const alertCount = unreadCount + pendingQuestions;

  // Latest doctor advice in the current scope. doctorAdvices is already
  // scoped by the context (selected user / member / own); for a doctor
  // with nobody selected it is the pooled queue, so the card then names
  // whose advice it is instead of implying it is the viewer's own.
  const latestAdvice = sortByDateDesc(doctorAdvices)[0] ?? null;

  const todayDow = new Date().getDay();
  const activeMeds = medications.filter(m => m.status === 'active');
  const upcomingVaccines = vaccineRecords
    .filter(v => v.nextDueDate && v.status !== 'completed')
    .sort((a, b) => parseDateToMs(a.nextDueDate) - parseDateToMs(b.nextDueDate))
    .slice(0, 3);
  const todayReminders = customReminders.filter(r => r.isActive && r.daysOfWeek.includes(todayDow)).slice(0, 3);
  const hasUpcoming = activeMeds.length > 0 || upcomingVaccines.length > 0 || todayReminders.length > 0;

  const dateLabel = (r: { date?: string; timestamp?: string }): string => {
    const d = r.date || r.timestamp;
    return d ? formatDateLabel(d).date : 'ရက်စွဲ မရှိပါ';
  };

  if (variant === 'strip') {
    // Tablet: alerts only, one slim line above the centre column.
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-amber-200 bg-amber-50 text-xs">
        <BellRing className="w-4 h-4 text-amber-600 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-semibold text-amber-900">
          {alertCount > 0
            ? `သတိပေးချက် ${alertCount} ခု ရှိပါသည်${unreadAlerts[0] ? ` — ${unreadAlerts[0].title}` : ''}${pendingQuestions > 0 ? ` (ဖြေရန်စောင့်နေသော မေးခွန်း ${pendingQuestions} ခု)` : ''}`
            : 'သတိပေးချက် အသစ် မရှိပါ'}
        </span>
        <button
          onClick={onOpenNotifications}
          className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-amber-800 text-[11px] font-bold cursor-pointer hover:bg-amber-100"
        >
          ကြည့်မည်
        </button>
      </div>
    );
  }

  const cardClass = 'bg-white rounded-3xl border border-slate-200 shadow-sm p-4';
  const headingClass = 'text-xs font-extrabold text-slate-800 flex items-center gap-1.5';

  return (
    <div className="space-y-4">
      {/* Alerts */}
      <section className={cardClass} aria-label="သတိပေးချက်များ">
        <h3 className={headingClass}>
          <BellRing className="w-4 h-4 text-amber-600" />
          သတိပေးချက်များ
          {alertCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">{alertCount}</span>
          )}
        </h3>
        {unreadAlerts.length === 0 && pendingQuestions === 0 ? (
          <p className="mt-2 text-xs text-slate-400 font-semibold">သတိပေးချက် အသစ် မရှိပါ</p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {pendingQuestions > 0 && (
              <button
                onClick={() => onNavigateTab('doctor_qa')}
                className="w-full text-left px-2.5 py-2 rounded-xl bg-amber-50 border border-amber-100 text-xs font-bold text-amber-900 cursor-pointer hover:bg-amber-100/70"
              >
                ❓ ဖြေရန်စောင့်နေသော မေးခွန်း {pendingQuestions} ခု
              </button>
            )}
            {unreadAlerts.map(n => (
              <button
                key={n.id}
                onClick={onOpenNotifications}
                className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <span className="block text-xs font-bold text-slate-800 truncate">{n.title}</span>
                <span className="block text-[11px] text-slate-500 truncate">{n.message}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Latest values — always labelled with whose they are + date */}
      <section className={cardClass} aria-label="နောက်ဆုံး တိုင်းတာချက်များ">
        <h3 className={headingClass}>နောက်ဆုံး တိုင်းတာချက်များ</h3>
        <p className="mt-0.5 text-[11px] text-slate-400 font-semibold">{personName} ၏ မှတ်တမ်းများ</p>
        {!latestBP && !latestGlu && !latestBMI ? (
          <p className="mt-2 text-xs text-slate-400 font-semibold">{personName} အတွက် မှတ်တမ်း မရှိသေးပါ</p>
        ) : (
          <div className="mt-2 space-y-1">
            {latestBP && (
              <button onClick={() => onNavigateTab('bp')} className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">သွေးပေါင်: {latestBP.systolic}/{latestBP.diastolic}</span>
                  <span className="block text-[10px] text-slate-400 font-semibold">တိုင်းတာတဲ့နေ့: {dateLabel(latestBP)}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              </button>
            )}
            {latestGlu && (
              <button onClick={() => onNavigateTab('sugar')} className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">သွေးချို: {latestGluValue ?? '—'}</span>
                  <span className="block text-[10px] text-slate-400 font-semibold">တိုင်းတာတဲ့နေ့: {dateLabel(latestGlu)}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              </button>
            )}
            {latestBMI && (
              <button onClick={() => onNavigateTab('bmi')} className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">BMI: {latestBMI.bmi}</span>
                  <span className="block text-[10px] text-slate-400 font-semibold">တိုင်းတာတဲ့နေ့: {dateLabel(latestBMI)}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Doctor advice */}
      <section className={cardClass} aria-label="ဆရာဝန် အကြံပြုချက်">
        <h3 className={headingClass}>
          <MessageSquareHeart className="w-4 h-4 text-indigo-600" />
          ဆရာဝန် အကြံပြုချက်
        </h3>
        {latestAdvice ? (
          <div className="mt-2">
            <p className="text-xs text-slate-700 leading-relaxed line-clamp-4">{latestAdvice.advice}</p>
            <p className="mt-1.5 text-[11px] text-slate-400 font-semibold">
              {latestAdvice.doctorName || 'ဆရာဝန်'}
              {isAdmin && !selectedPatient && latestAdvice.patientName ? ` → ${latestAdvice.patientName}` : ''}
              {latestAdvice.date ? ` • ${formatDateLabel(latestAdvice.date).date}` : ''}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-400 font-semibold">အကြံပြုချက် မရှိသေးပါ</p>
        )}
      </section>

      {/* Upcoming */}
      <section className={cardClass} aria-label="လာမည့် အရာများ">
        <h3 className={headingClass}>
          <CalendarClock className="w-4 h-4 text-teal-600" />
          လာမည့် အရာများ
        </h3>
        {!hasUpcoming ? (
          <p className="mt-2 text-xs text-slate-400 font-semibold">လာမည့် အရာ မရှိပါ</p>
        ) : (
          <div className="mt-2 space-y-1.5 text-xs">
            {activeMeds.slice(0, 4).map(m => (
              <button key={m.id} onClick={() => onNavigateTab('medications')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <Pill className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{m.name}{m.dosage ? ` ${m.dosage}` : ''}</span>
                {(m.doseTime || m.doseTime2) && (
                  <span className="shrink-0 text-[11px] font-bold text-slate-400">{[m.doseTime, m.doseTime2].filter(Boolean).join(' / ')}</span>
                )}
              </button>
            ))}
            {upcomingVaccines.map(v => (
              <button key={v.id} onClick={() => onNavigateTab('vaccine')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <Syringe className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{v.vaccineName}</span>
                <span className={`shrink-0 text-[11px] font-bold ${v.status === 'overdue' ? 'text-rose-600' : 'text-slate-400'}`}>
                  {v.nextDueDate ? formatDateLabel(v.nextDueDate).date : ''}
                </span>
              </button>
            ))}
            {todayReminders.map(r => (
              <button key={r.id} onClick={() => onNavigateTab('reminders')} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer text-left">
                <BellRing className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">{r.title}</span>
                <span className="shrink-0 text-[11px] font-bold text-slate-400">{r.time}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
