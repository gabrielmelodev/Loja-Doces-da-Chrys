"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

const KEY = "doces-instalar";

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="mx-0.5 inline h-[18px] w-[18px] -translate-y-px text-[#0a84ff]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 15V3M8 7l4-4 4 4" />
      <path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" />
    </svg>
  );
}

/** Convida a instalar o site como app, num banner flutuante estilo iPhone.
 *  Some sozinho se já estiver instalado ou se a pessoa dispensar. */
export default function InstallApp() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const standalone =
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(KEY) === "0";
    } catch {}
    if (standalone || dismissed) return;

    // Entra depois de um instante, como uma notificação, para não competir com a abertura.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setOpen(true), 2500);
    };

    const ua = navigator.userAgent;
    const isIos =
      /iphone|ipad|ipod/i.test(ua) ||
      (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    if (isIos) {
      setIos(true);
      show();
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      show();
    };
    const onInstalled = () => setOpen(false);
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(timer);
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, "0");
    } catch {}
  };
  const install = async () => {
    if (evt) {
      await evt.prompt();
      await evt.userChoice.catch(() => null);
      setEvt(null);
      setOpen(false);
    } else if (ios) setSteps((v) => !v);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Instalar aplicativo"
          className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+18px)] z-[70] mx-auto w-[min(calc(100%-20px),440px)] rounded-[28px] bg-white/95 p-3.5 text-left text-[#1d1d1f] shadow-[0_18px_50px_rgba(0,0,0,.38)] ring-1 ring-black/5 backdrop-blur-2xl backdrop-saturate-200"
          initial={{ opacity: 0, y: -48, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -36, scale: 0.96 }}
          transition={{ type: "spring", damping: 24, stiffness: 320 }}
        >
          <button
            type="button"
            aria-label="Dispensar"
            onClick={dismiss}
            className="absolute -left-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-zinc-200/95 text-[15px] leading-none text-zinc-600 shadow-md ring-1 ring-black/5 transition-transform active:scale-90"
          >
            ×
          </button>

          <div className="flex items-center gap-3">
            <Image
              className="h-[52px] w-[52px] shrink-0 rounded-[12px] shadow-[0_2px_8px_rgba(0,0,0,.28)] ring-1 ring-black/10"
              src="/images/logo_chrys.png"
              alt=""
              width={52}
              height={52}
              unoptimized
            />
            <div className="min-w-0 flex-1">
              <strong className="block text-[15px] font-semibold leading-tight tracking-[-0.01em]">
                Instale o app da Chrys
              </strong>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#6e6e73]">
                {steps
                  ? "Siga os passos abaixo no Safari."
                  : "Abre direto da tela inicial, sem barra do navegador."}
              </span>
            </div>
            {(evt || ios) && (
              <button
                type="button"
                onClick={install}
                className="h-8 shrink-0 rounded-full bg-[#1f6b4a] px-4 text-[14px] font-semibold text-white transition-transform active:scale-95"
              >
                {evt ? "Instalar" : steps ? "Entendi" : "Como?"}
              </button>
            )}
          </div>

          <AnimatePresence initial={false}>
            {steps && (
              <motion.ol
                className="mt-3 grid list-none gap-2 overflow-hidden border-t border-black/10 pt-3 text-[14px] leading-snug"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <li className="flex items-start gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#1f6b4a] text-[11px] font-bold text-white">
                    1
                  </span>
                  <span>
                    Toque em <ShareIcon /> <b>Compartilhar</b>, na barra do
                    Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#1f6b4a] text-[11px] font-bold text-white">
                    2
                  </span>
                  <span>
                    Escolha <b>Adicionar à Tela de Início</b>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#1f6b4a] text-[11px] font-bold text-white">
                    3
                  </span>
                  <span>
                    Confirme em <b>Adicionar</b>.
                  </span>
                </li>
              </motion.ol>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
