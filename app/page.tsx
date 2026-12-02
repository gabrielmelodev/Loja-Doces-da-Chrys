"use client";

/* eslint-disable @next/next/no-img-element */

import React, {
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import CupomAcoes from "./components/cupom-acoes";
import CupomTicket from "./components/cupom-ticket";
import { WHATSAPP } from "@/lib/contato";

/* -------------------------------------------------------------------------- */
/*  Tipos e constantes                                                        */
/* -------------------------------------------------------------------------- */

export type WelcomeFormData = {
  nome: string;
  whatsapp: string;
  email: string;
  cidade: string;
  uf: string;
  nascimento: string;
  cpf: string;
  consent: boolean;
};

type FieldName = keyof WelcomeFormData;
type FormErrors = Partial<Record<FieldName, string>>;

type Props = {
  /**
   * Conecte aqui a API responsável pelo cadastro e emissão do cupom.
   * Deve retornar o código do cupom. Se não for informada, é gerado
   * um cupom de demonstração.
   */
  onSubmit?: (data: WelcomeFormData) => Promise<CouponResult>;
};

type CouponResult = { coupon: string; token?: string; link?: string; validadeBr?: string; descricao?: string };

/** Envia o cadastro para a API (/api/cadastro), que valida tudo, grava o cliente e emite o cupom. */
async function enviarCadastro(data: WelcomeFormData, honeypot: string, tempoMs: number): Promise<CouponResult> {
  const res = await fetch("/api/cadastro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, site: honeypot, tempoMs }),
  });
  const json = (await res.json().catch(() => ({}))) as Partial<CouponResult> & { erro?: string };
  if (!res.ok || !json.coupon) throw new Error(json.erro || "Não foi possível concluir seu cadastro agora. Tente novamente em instantes.");
  return json as CouponResult;
}

const INITIAL_FORM: WelcomeFormData = {
  nome: "",
  whatsapp: "",
  email: "",
  cidade: "",
  uf: "",
  nascimento: "",
  cpf: "",
  consent: false,
};

// Ordem usada para focar o primeiro campo com erro.
const FIELD_ORDER: FieldName[] = [
  "nome",
  "whatsapp",
  "email",
  "cidade",
  "uf",
  "nascimento",
  "cpf",
  "consent",
];

const STATES = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
];

const QUOTES = [
  { title: "Amor em forma de doce.", subtitle: "Você é especial pra gente." },
  {
    title: "Pequenos momentos, grandes sabores.",
    subtitle: "Feitos com carinho para você.",
  },
  {
    title: "A felicidade tem gosto de doce.",
    subtitle: "Seu dia merece esse carinho.",
  },
  {
    title: "Um mimo para adoçar sua vida.",
    subtitle: "Confeitamos felicidade.",
  },
];

/* -------------------------------------------------------------------------- */
/*  Utilitários de validação e máscara                                        */
/* -------------------------------------------------------------------------- */

const onlyDigits = (value: string) => value.replace(/\D/g, "");

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isValidPhone(value: string) {
  const digits = onlyDigits(value);
  if (digits.length !== 10 && digits.length !== 11) return false;
  // DDD válido (11–99) e, para celular (11 dígitos), começa com 9
  if (Number(digits.slice(0, 2)) < 11) return false;
  if (digits.length === 11 && digits[2] !== "9") return false;
  return true;
}

function isValidCpf(value: string) {
  const cpf = onlyDigits(value);
  if (!cpf) return true; // campo opcional
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(cpf[i]) * (10 - i);
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(cpf[i]) * (11 - i);
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  return digit === Number(cpf[10]);
}

function formatPhone(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatCpf(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

/** Data de hoje no fuso local, no formato YYYY-MM-DD. */
function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function validate(form: WelcomeFormData, today: string): FormErrors {
  const errors: FormErrors = {};

  if (form.nome.trim().split(/\s+/).filter(Boolean).length < 2)
    errors.nome = "Informe seu nome e sobrenome.";
  if (!isValidPhone(form.whatsapp))
    errors.whatsapp = "Informe um celular válido com DDD.";
  if (!isValidEmail(form.email)) errors.email = "Informe um e-mail válido.";
  if (!form.cidade.trim()) errors.cidade = "Informe a cidade.";
  if (!form.uf) errors.uf = "Selecione o estado.";

  if (form.nascimento) {
    const date = new Date(`${form.nascimento}T00:00:00`);
    if (
      Number.isNaN(date.getTime()) ||
      form.nascimento > today ||
      date.getFullYear() < 1900
    ) {
      errors.nascimento = "Informe uma data válida.";
    }
  }

  if (!isValidCpf(form.cpf)) errors.cpf = "CPF inválido (ou deixe em branco).";
  if (!form.consent)
    errors.consent = "É necessário autorizar o uso dos dados para continuar.";

  return errors;
}

/* -------------------------------------------------------------------------- */
/*  Classes compartilhadas                                                    */
/* -------------------------------------------------------------------------- */

// text-base no mobile evita o zoom automático do iOS ao focar o campo.
const inputClass =
  "peer h-[58px] w-full rounded-lg border bg-white px-4 pb-2 pt-5 text-base text-slate-800 outline-none transition placeholder:text-transparent focus:border-[#9b6845] focus:ring-4 focus:ring-[#9b6845]/10 disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm";

const floatingLabelClass =
  "pointer-events-none absolute left-3 top-[19px] bg-white px-1 text-sm text-slate-400 transition-all peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:font-semibold peer-focus:text-[#895a3c] peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:font-semibold";

const fixedLabelClass =
  "pointer-events-none absolute left-3 top-1.5 bg-white px-1 text-[10px] font-semibold text-[#E27889]";

const eyebrowClass =
  "text-[11px] font-bold uppercase tracking-[0.17em] text-[#E27889]";

const secondaryButtonClass =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#E27889] bg-white px-3 py-2.5 text-xs font-semibold text-[#E27889] transition hover:bg-[#E27889]/5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#E27889]/25";

/* -------------------------------------------------------------------------- */
/*  Componentes de campo                                                      */
/* -------------------------------------------------------------------------- */

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: FieldName;
  label: ReactNode;
  error?: string;
  /** Mantém o label sempre no topo (ex.: campo de data). */
  alwaysFloat?: boolean;
};

function Field({
  id,
  label,
  error,
  alwaysFloat = false,
  className = "",
  ...props
}: FieldProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          name={id}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClass} ${error ? "border-red-400" : "border-slate-200"} ${className}`}
          {...props}
        />
        <label
          htmlFor={id}
          className={alwaysFloat ? fixedLabelClass : floatingLabelClass}
        >
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function OptionalHint({ children }: { children: ReactNode }) {
  return <span className="font-normal text-slate-400">{children}</span>;
}

/* -------------------------------------------------------------------------- */
/*  Componente principal                                                      */
/* -------------------------------------------------------------------------- */

function DocesDaChrysWelcomeForm({ onSubmit }: Props) {
  const [form, setForm] = useState<WelcomeFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponInfo, setCouponInfo] = useState<CouponResult | null>(null);
  const openedAt = useRef(0);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(3);

  const successRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  const quote = useMemo(() => QUOTES[quoteIndex], [quoteIndex]);
  const today = useMemo(todayISO, []);

  // Marca quando o formulário apareceu (robôs preenchem em milissegundos).
  useEffect(() => { openedAt.current = Date.now(); }, []);

  // Limpa o timer ao desmontar.
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  // Leva o foco para a mensagem de sucesso (leitores de tela + teclado).
  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  const update = <K extends FieldName>(key: K, value: WelcomeFormData[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) =>
      current[key] ? { ...current, [key]: undefined } : current,
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate(form, today);
    setErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((key) => nextErrors[key]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    const payload: WelcomeFormData = {
      ...form,
      nome: form.nome.trim(),
      email: form.email.trim().toLowerCase(),
      cidade: form.cidade.trim(),
    };

    setSubmitting(true);
    setSubmitError("");
    try {
      const result = onSubmit
        ? await onSubmit(payload)
        : await enviarCadastro(payload, honeypotRef.current?.value ?? "", Date.now() - openedAt.current);
      setCoupon(result.coupon);
      setCouponInfo(result);
      setSubmitted(true);
    } catch (e) {
      setSubmitError(
        e instanceof Error && e.message
          ? e.message
          : "Não foi possível concluir seu cadastro agora. Tente novamente em instantes.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCoupon = async () => {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="h-dvh w-full overflow-hidden bg-white font-sans text-slate-800">
      <div className="flex h-full flex-col lg:grid lg:grid-cols-[0.92fr_1.08fr]">
        {/* ------------------------------ Painel visual ------------------------------ */}
        <aside
          className="relative flex h-[210px] shrink-0 flex-col justify-between bg-cover bg-center p-5 text-white sm:h-[280px] sm:p-8 lg:h-full lg:p-10"
          style={{
            backgroundImage:
              "linear-gradient(180deg, rgba(38,22,13,.08), rgba(35,19,11,.76)), url('/images/form/chrys-bg.jpg')",
          }}
        >
          <img
            src="/images/form/logo-chrys.svg"
            alt="Doces da Chrys"
            width={76}
            height={76}
            fetchPriority="high"
            decoding="async"
            className="h-auto w-[56px] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,.35)] sm:w-[64px] lg:w-[84px]"
          />

          <div className="pb-0 lg:pb-8">
            <p
              key={quote.title}
              aria-live="polite"
              className="max-w-[440px] font-serif text-2xl leading-[1.12] sm:text-3xl lg:text-5xl"
            >
              {quote.title}
            </p>
            <p className="mt-2 text-xs font-light tracking-wide text-white/85 sm:mt-4 sm:text-sm">
              {quote.subtitle}
            </p>
            <div
              className="mt-4 flex items-center gap-1 sm:mt-7"
              role="group"
              aria-label="Frases"
            >
              {QUOTES.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  aria-label={`Mostrar frase ${index + 1}`}
                  aria-pressed={quoteIndex === index}
                  onClick={() => setQuoteIndex(index)}
                  // Área de toque maior (24px) com indicador visual pequeno
                  className="group flex h-6 items-center focus:outline-none"
                >
                  <span
                    className={`block h-2 rounded-full transition-all motion-reduce:transition-none group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-black/40 ${
                      quoteIndex === index
                        ? "w-7 bg-white"
                        : "w-2 bg-white/50 group-hover:bg-white/80"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ------------------------------- Formulário ------------------------------- */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-[#fbf5ec] px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:py-10 lg:px-14">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <img
              src="/images/form/chrys.svg"
              alt="Doces da Chrys"
              width={190}
              height={100}
              decoding="async"
              className="h-auto max-h-[72px] w-[140px] object-contain object-left sm:max-h-[100px] sm:w-[190px]"
            />
          </header>

          <section className="mx-auto my-auto w-full max-w-[510px] py-8 sm:py-12">
            {!submitted ? (
              <form onSubmit={handleSubmit} noValidate>
                {/* Campo-isca contra robôs: invisível para pessoas. Não preencha. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label htmlFor="hp_chrys">Não preencha este campo</label>
                  <input ref={honeypotRef} id="hp_chrys" name="hp_chrys" type="text" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" defaultValue="" />
                </div>
                <p className={`${eyebrowClass} mb-10 sm:mb-16`}>
                  Oferta de boas-vindas
                </p>
                <h1 className="mb-3 font-serif text-3xl leading-tight text-[#E27889] sm:text-[2.7rem]">
                  Permita-se um docinho por nossa conta
                </h1>
                <p className="mb-7 text-sm font-light leading-relaxed text-slate-500">
                  Cadastre-se e ganhe um cupom para usar na próxima compra. Leva
                  menos de um minuto.
                </p>

                <div className="mb-4">
                  <Field
                    id="nome"
                    label="Nome completo"
                    autoComplete="name"
                    value={form.nome}
                    error={errors.nome}
                    disabled={submitting}
                    onChange={(e) => update("nome", e.target.value)}
                  />
                </div>

                <div className="mb-4">
                  <Field
                    id="whatsapp"
                    label="WhatsApp / Celular"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    value={form.whatsapp}
                    error={errors.whatsapp}
                    disabled={submitting}
                    onChange={(e) =>
                      update("whatsapp", formatPhone(e.target.value))
                    }
                  />
                </div>

                <div className="mb-4">
                  <Field
                    id="email"
                    label="E-mail"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={form.email}
                    error={errors.email}
                    disabled={submitting}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </div>

                <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px] sm:gap-3">
                  <Field
                    id="cidade"
                    label="Cidade"
                    autoComplete="address-level2"
                    value={form.cidade}
                    error={errors.cidade}
                    disabled={submitting}
                    onChange={(e) => update("cidade", e.target.value)}
                  />

                  <div>
                    <div className="relative">
                      <select
                        id="uf"
                        name="uf"
                        autoComplete="address-level1"
                        value={form.uf}
                        disabled={submitting}
                        aria-invalid={errors.uf ? true : undefined}
                        aria-describedby={errors.uf ? "uf-error" : undefined}
                        onChange={(e) => update("uf", e.target.value)}
                        className={`${inputClass} appearance-none pr-10 text-black ${errors.uf ? "border-red-400" : "border-slate-200"}`}
                      >
                        <option value="" disabled hidden></option>
                        {STATES.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <label htmlFor="uf" className={fixedLabelClass}>
                        UF
                      </label>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </div>
                    {errors.uf && (
                      <p
                        id="uf-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.uf}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mb-2 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
                  <Field
                    id="nascimento"
                    type="date"
                    alwaysFloat
                    min="1900-01-01"
                    max={today}
                    autoComplete="bday"
                    value={form.nascimento}
                    error={errors.nascimento}
                    disabled={submitting}
                    onChange={(e) => update("nascimento", e.target.value)}
                    label={
                      <>
                        Nascimento <OptionalHint>(p/ seu mimo)</OptionalHint>
                      </>
                    }
                  />

                  <Field
                    id="cpf"
                    inputMode="numeric"
                    autoComplete="off"
                    value={form.cpf}
                    error={errors.cpf}
                    disabled={submitting}
                    onChange={(e) => update("cpf", formatCpf(e.target.value))}
                    label={
                      <>
                        CPF <OptionalHint>(opcional)</OptionalHint>
                      </>
                    }
                  />
                </div>

                <div className="my-5">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed ${errors.consent ? "text-red-700" : "text-slate-500"}`}
                  >
                    <input
                      id="consent"
                      name="consent"
                      type="checkbox"
                      checked={form.consent}
                      disabled={submitting}
                      aria-invalid={errors.consent ? true : undefined}
                      aria-describedby={
                        errors.consent ? "consent-error" : undefined
                      }
                      onChange={(e) => update("consent", e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#E27889]"
                    />
                    <span>
                      Autorizo a Doces da Chrys a usar meus dados para enviar
                      ofertas e novidades, conforme a{" "}
                      <a
                        className="text-[#E27889] underline underline-offset-2"
                        href="/politica-de-privacidade"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Política de Privacidade
                      </a>
                      . Posso cancelar quando quiser.
                    </span>
                  </label>
                  {errors.consent && (
                    <p
                      id="consent-error"
                      role="alert"
                      className="mt-1 pl-[26px] text-xs text-red-600"
                    >
                      {errors.consent}
                    </p>
                  )}
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
                  >
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[55px] w-full rounded-lg bg-[#E27889] text-sm font-semibold tracking-wide text-white transition hover:-translate-y-0.5 hover:bg-[#68432f] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#895a3c]/20 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  {submitting ? "Enviando..." : "Quero meu mimo"}
                </button>

                <p className="mt-4 text-center text-[11px] font-light leading-relaxed text-slate-400">
                  Tratamento de dados conforme a LGPD (Lei nº 13.709/2018) e
                  nossa{" "}
                  <a
                    className="text-[#E27889] underline underline-offset-2"
                    href="/politica-de-privacidade"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Política de Privacidade
                  </a>
                  . Não compartilhamos seus dados com terceiros.
                </p>
              </form>
            ) : (
              <div ref={successRef} tabIndex={-1} className="outline-none">
                <p className={`${eyebrowClass} mb-3`}>Presente liberado</p>
                <h2 className="font-serif text-3xl text-[#E27889] sm:text-4xl">
                  Tudo certo!
                </h2>
                <p className="mb-6 mt-3 text-sm text-slate-500">
                  Seu mimo de boas-vindas está liberado. Aproveite:
                </p>

                <CupomTicket
                  codigo={coupon}
                  descricao={couponInfo?.descricao || "Presente de boas-vindas"}
                  validadeBr={couponInfo?.validadeBr}
                />
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <a
                    href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá! Quero fazer um pedido usando meu cupom ${coupon} da Doces da Chrys.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] flex-1 items-center justify-center rounded-lg bg-[#1faa59] px-4 text-sm font-semibold text-white transition hover:bg-[#188f4a]"
                  >
                    Pedir pelo WhatsApp
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                  <button
                    type="button"
                    onClick={copyCoupon}
                    className={`${secondaryButtonClass} min-h-[48px]`}
                  >
                    <span aria-live="polite">
                      {copied ? "Copiado!" : "Copiar código"}
                    </span>
                  </button>
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Guarde seu cupom: salve na galeria, baixe em PDF ou compartilhe.
                </p>
                <CupomAcoes
                  cupom={{ codigo: coupon, descricao: couponInfo?.descricao || "Presente de boas-vindas", validadeBr: couponInfo?.validadeBr || "", nome: form.nome.trim().split(/\s+/)[0] }}
                  link={couponInfo?.link}
                />
                {couponInfo?.link && (
                  <p className="mt-1 text-xs text-slate-500">
                    Seu cupom também fica salvo em{" "}
                    <a href={couponInfo.link} className="font-semibold text-[#B8475A] underline">
                      uma página só sua
                    </a>
                    . Guarde esse link.
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-400">
                  *Válido conforme as condições da promoção. Uso único, um cupom por cliente.
                </p>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

/** O Next não aceita props em páginas; o formulário continua aceitando `onSubmit` se for reutilizado em outro lugar. */
export default function Page() {
  return <DocesDaChrysWelcomeForm />;
}
