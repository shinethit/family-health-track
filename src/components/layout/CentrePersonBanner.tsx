import React from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHealthData } from '../../context/HealthDataContext';

// v2.4.26 — whose data is in the centre column, unmistakably labelled.
//
// On big screens the family switcher is always visible in the left
// rail, so the centre column must always say whose records it shows —
// at every width >= 768px and on every tab, not only on record tabs.
// This banner is pinned (sticky) under the tab strip while the centre
// scrolls. It never renders on phones: there the existing compact
// ViewingAsIndicator / selected-user banner are unchanged.

export const CentrePersonBanner: React.FC = () => {
  const { profile, isAdmin } = useAuth();
  const { selectedPatient, selectedFamilyMember, selectedFamilyMemberId, familyMembers } = useHealthData();

  let name: string;
  let subline: string;
  if (isAdmin && selectedPatient) {
    name = selectedPatient.displayName;
    subline = `အသုံးပြုသူ${selectedPatient.age ? ` • ${selectedPatient.age} နှစ်` : ''} — ဤသူ၏ မှတ်တမ်းများ ပြနေပါသည်`;
  } else if (isAdmin) {
    name = profile?.displayName || 'ကိုယ်တိုင်';
    subline = 'ကိုယ်တိုင်၏ မြင်ကွင်း — အသုံးပြုသူ တစ်ဦးကို ရွေးလျှင် ထိုသူ၏ မှတ်တမ်းများ ပြပါမည်';
  } else if (selectedFamilyMember) {
    name = selectedFamilyMember.name;
    subline = `မိသားစုဝင်${selectedFamilyMember.relationship ? ` • ${selectedFamilyMember.relationship}` : ''} — ဤသူ၏ မှတ်တမ်းများ ပြနေပါသည်`;
  } else if (selectedFamilyMemberId === 'all') {
    name = `အားလုံး (ကိုယ်တိုင် + ${familyMembers.length} ဦး)`;
    subline = 'မိသားစု အားလုံး၏ မှတ်တမ်းများ ပေါင်းပြနေပါသည် — မှတ်တမ်းတိုင်းတွင် ပိုင်ရှင်အမည် ပါပါသည်';
  } else {
    name = profile?.displayName || 'ကိုယ်တိုင်';
    subline = 'ကိုယ်တိုင် — မိမိ၏ မှတ်တမ်းများသာ ပြနေပါသည်';
  }

  return (
    <div
      className="sticky z-20 mb-3 flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/95 backdrop-blur-md shadow-xs"
      style={{ top: 'var(--shell-sticky-top, 125px)' }}
      aria-label={`ကြည့်နေသည်: ${name}`}
    >
      <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
        {name?.charAt(0) || 'U'}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold text-emerald-950 truncate flex items-center gap-1.5">
          <Users className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="truncate">ကြည့်နေသည်: {name}</span>
        </p>
        <p className="text-[11px] font-semibold text-emerald-800/80 truncate">{subline}</p>
      </div>
    </div>
  );
};
