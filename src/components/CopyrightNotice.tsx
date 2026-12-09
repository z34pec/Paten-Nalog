import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export function PetrikaTrademarkMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="18.5" stroke="#1E3A5F" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="15" stroke="#1E3A5F" strokeOpacity="0.28" strokeWidth="1" />
      <path
        d="M12.5 26V14H17.2C19.3 14 20.6 15.1 20.6 17C20.6 18.9 19.3 20 17.2 20H14.5V26H12.5ZM14.5 18.3H17C18 18.3 18.6 17.8 18.6 17C18.6 16.2 18 15.7 17 15.7H14.5V18.3Z"
        fill="#1E3A5F"
      />
      <path
        d="M22.2 24.4C22.8 24.5 23.3 24.5 23.7 24.3C24.3 24.1 24.6 23.5 24.6 22.5V14H26.7V22.6C26.7 24.8 25.5 26.2 23.5 26.2C22.9 26.2 22.5 26.1 22.2 26V24.4Z"
        fill="#1E3A5F"
      />
    </svg>
  );
}

export function CopyrightFooter({ compact = false }: { compact?: boolean }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <footer
        className={`no-print ${
          compact
            ? 'mt-6 text-center'
            : 'border-t border-slate-200 bg-white mt-auto'
        }`}
      >
        <div
          className={
            compact
              ? 'flex flex-col items-center gap-1.5 text-xs text-slate-500'
              : 'max-w-[1520px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600'
          }
        >
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <PetrikaTrademarkMark className="w-6 h-6 shrink-0" />
            <span className="font-semibold text-slate-800">
              © 2026 Петрика Јанеку®
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span>
              Сите права се задржани согласно Законските акти.
            </span>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Правна заштита и авторски права
          </button>
        </div>
      </footer>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-notice-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PetrikaTrademarkMark className="w-9 h-9 shrink-0" />
                <div>
                  <h2 id="legal-notice-title" className="text-base font-bold text-slate-900">
                    Заштитен знак и авторски права
                  </h2>
                  <p className="text-xs text-slate-500">
                    © 2026 Петрика Јанеку® · Сите права се задржани
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Затвори"
                className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
              <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <ShieldCheck className="w-5 h-5 text-[#1E3A5F] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">
                    Носител на авторски права: Петрика Јанеку
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Овој програм („Патни Налози“), вклучувајќи го изворниот код, дизајнот и функционалностите, претставува заштитено авторско дело и заштитен знак на Петрика Јанеку.
                  </p>
                </div>
              </div>

              <p>
                Секоја неовластена дистрибуција, копирање, преземање, препродажба, изнајмување или комерцијална наплата на овој програм (во целост или делумно) без претходна изречна писмена согласност од авторот е строго забранета и подлежи на <strong>Законските акти</strong> за заштита на авторското право и сродните права.
              </p>

              <p>
                Сите права се задржани согласно Законските акти. Против секое лице или субјект кое неовластено го презема, дистрибуира или продава овој програм, носителот на правата <strong>Петрика Јанеку</strong> го задржува целосното право на судска заштита и надомест на материјална и нематеријална штета (отштета).
              </p>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Разбрано
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
