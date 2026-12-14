import React from 'react';
import {
  HeartPulse,
  Menu,
  FileText,
  Bell,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { CURRENT_SYSTEM_VERSION } from '../../constants/version';

interface NavbarProps {
  onOpenSidebar: () => void;
  onOpenNotifications: () => void;
  onOpenPassportModal?: () => void;
  onOpenVersionHistory?: () => void;
  onManualCheckVersion?: () => void;
  // v2.4.26: on big screens the left rail carries navigation, so the
  // drawer button hides — except in the doctor portal, where the left
  // column is the user directory and the drawer is the way out.
  hideMenuButton?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenSidebar,
  onOpenNotifications,
  onOpenPassportModal,
  onOpenVersionHistory,
  onManualCheckVersion,
  hideMenuButton = false
}) => {
  const { profile, isAdmin } = useAuth();
  const { unreadCount } = useNotifications();

  // Note: Change Password is opened from the Sidebar and rendered in App —
  // it used to live here with no button that could ever open it.
  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2.5">
              <button onClick={onOpenSidebar} aria-label="မီနူး ဖွင့်မည်" className={`${hideMenuButton ? 'hidden' : ''} p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer`}>
                <Menu className="w-6 h-6" />
              </button>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-0.5 shadow-sm flex items-center justify-center shrink-0">
                <HeartPulse className="w-5 h-5 text-white animate-pulse" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base text-slate-900 tracking-tight">
                  Family Health Track
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={onOpenVersionHistory}
                    className="px-2 py-0.5 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-extrabold font-mono transition-colors cursor-pointer"
                    title="Version History ကြည့်ရန် နှိပ်ပါ"
                  >
                    {CURRENT_SYSTEM_VERSION}
                  </button>
                  {onManualCheckVersion && (
                    <button
                      onClick={onManualCheckVersion}
                      className="p-2 rounded-full bg-slate-100 hover:bg-emerald-100 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer active:scale-90"
                      title="စနစ်ဗားရှင်း စစ်ဆေးမည်"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
               <button
                onClick={onOpenNotifications}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 px-1 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {onOpenPassportModal && (
                <button
                  onClick={onOpenPassportModal}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                >
                  <FileText className="w-4 h-4" />
                  <span className="hidden sm:inline">အစီရင်ခံစာ</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
