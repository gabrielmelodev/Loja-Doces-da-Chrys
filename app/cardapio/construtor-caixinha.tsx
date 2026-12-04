"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Gift, Minus, Plus, ShoppingBasket } from "lucide-react";
import { useMemo, useState } from "react";
import {
  APRESENTACOES_CAIXINHA,
  CAPACIDADE_CAIXINHA,
  CHAVE_CAIXINHA_PENDENTE,
  FINALIDADES_CAIXINHA,
  SABORES_CAIXINHA,
} from "../caixinha-config";
import type { DetalhesCaixinha, FinalidadeCaixinha } from "../caixinha-config";

const EMOJIS_SABORES: Record<string, string> = {
  Pêssego: "🍑",
  Morango: "🍓",
  "Frutas Vermelhas": "🫐",
  Suspiro: "☁️",
  Ameixa: "🍇",
};

const CORES_SABORES: Record<string, string> = {
  Pêssego: "#f7b787",
  Morango: "#e27889",
  "Frutas Vermelhas": "#b4506e",
  Suspiro: "#f6e3e8",
  Ameixa: "#9a6a93",
};

const ETAPAS = [
  { numero: 1, nome: "Escolha os doces" },
  { numero: 2, nome: "Dê seu toque" },
  { numero: 3, nome: "Revise a caixa" },
];

export default function ConstrutorCaixinha() {
  const router = useRouter();
  const movimentoReduzido = useReducedMotion();
  const [etapa, setEtapa] = useState(1);
  const [docesSelecionados, setDocesSelecionados] = useState<string[]>([]);
  const [finalidade, setFinalidade] = useState<FinalidadeCaixinha>("Presente");
  const [apresentacao, setApresentacao] = useState(APRESENTACOES_CAIXINHA.Presente[0]);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const quantidades = useMemo(
    () =>
      SABORES_CAIXINHA.reduce<Record<string, number>>((resultado, sabor) => {
        resultado[sabor] = docesSelecionados.filter((item) => item === sabor).length;
        return resultado;
      }, {}),
    [docesSelecionados],
  );
  const faltam = CAPACIDADE_CAIXINHA - docesSelecionados.length;

  function adicionarDoce(sabor: string) {
    setDocesSelecionados((atuais) =>
      atuais.length < CAPACIDADE_CAIXINHA ? [...atuais, sabor] : atuais,
    );
    setErro("");
  }

  function removerDoce(sabor: string) {
    setDocesSelecionados((atuais) => {
      const indice = atuais.lastIndexOf(sabor);
      return indice < 0 ? atuais : [...atuais.slice(0, indice), ...atuais.slice(indice + 1)];
    });
    setErro("");
  }

  function continuar() {
    if (etapa === 1 && faltam > 0) {
      setErro(`Escolha mais ${faltam} potinhos para completar sua caixinha.`);
      return;
    }
    setErro("");
    setEtapa((atual) => Math.min(3, atual + 1));
  }

  function voltar() {
    setErro("");
    setEtapa((atual) => Math.max(1, atual - 1));
  }

  function colocarNaCestinha() {
    if (docesSelecionados.length !== CAPACIDADE_CAIXINHA) {
      setEtapa(1);
      setErro("Complete os 24 potinhos antes de adicionar a caixinha.");
      return;
    }

    const caixinha: DetalhesCaixinha = {
      finalidade,
      apresentacao,
      mensagem: mensagem.trim(),
      sabores: SABORES_CAIXINHA
        .filter((sabor) => quantidades[sabor] > 0)
        .map((sabor) => ({ sabor, quantidade: quantidades[sabor] })),
    };

    try {
      window.sessionStorage.setItem(CHAVE_CAIXINHA_PENDENTE, JSON.stringify(caixinha));
      router.push("/cardapio?caixinha=adicionada");
    } catch (erroAoSalvar) {
      console.error("Não foi possível preparar a caixinha para a cestinha:", erroAoSalvar);
      setErro("Não foi possível salvar sua caixinha neste navegador. Tente novamente.");
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="dc">
        <div className="dc-band">
          <header className="dc-top">
            <Link className="dc-brand" href="/cardapio">
              Doces da Chrys
            </Link>
            <Link className="dc-home" href="/cardapio">
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar à loja
            </Link>
          </header>
          <section className="dc-hero is-compact" aria-labelledby="caixinha-page-title">
            <div className="dc-hero-copy">
              <h1 id="caixinha-page-title">Sua caixa, sua história</h1>
              <p>Monte um presente doce, pensado por você em cada detalhe. Caixinha com 24 potinhos de 50 ml, para presentear, celebrar ou agradecer.</p>
            </div>
          </section>
        </div>
        <div className="dc-scallop" aria-hidden="true" />

        <main className="dc-main" aria-labelledby="caixinha-page-title">
          <ol className="dc-steps" aria-label="Etapas da montagem da caixinha">
            {ETAPAS.map((item) => (
              <li
                key={item.numero}
                className={etapa === item.numero ? "is-current" : etapa > item.numero ? "is-done" : ""}
                aria-current={etapa === item.numero ? "step" : undefined}
              >
                <span aria-hidden="true">{etapa > item.numero ? <Check size={16} /> : item.numero}</span>
                <span>{item.nome}</span>
              </li>
            ))}
          </ol>

          <div className="dc-wiz">
            <aside className="dc-gift-card" aria-label="Prévia da sua caixinha">
              <div className="dc-gift-head">
                <h2>Sua caixinha</h2>
                <span className="dc-count">
                  {docesSelecionados.length}/{CAPACIDADE_CAIXINHA}
                </span>
              </div>

              <div className="dc-gift">
                <div className="dc-gift-lid">
                  <span>Doces da Chrys</span>
                  <Gift size={18} aria-hidden="true" />
                </div>
                <div
                  className="dc-gift-grid"
                  role="img"
                  aria-label={`${docesSelecionados.length} de 24 potinhos escolhidos`}
                >
                  {Array.from({ length: CAPACIDADE_CAIXINHA }, (_, indice) => {
                    const sabor = docesSelecionados[indice];
                    return (
                      <div className={`dc-slot${sabor ? " is-filled" : ""}`} key={indice}>
                        <AnimatePresence initial={false} mode="wait">
                          {sabor && (
                            <motion.span
                              key={`${indice}-${sabor}`}
                              className="dc-sweet"
                              style={{ backgroundColor: CORES_SABORES[sabor] }}
                              initial={movimentoReduzido ? false : { opacity: 0, scale: 0.2, y: -28, rotate: -18 }}
                              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                              exit={movimentoReduzido ? undefined : { opacity: 0, scale: 0.6, y: 12 }}
                              transition={{ type: "spring", stiffness: 440, damping: 22 }}
                              aria-hidden="true"
                            >
                              {EMOJIS_SABORES[sabor]}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="dc-gift-caption" role="status" aria-live="polite">
                {docesSelecionados.length === CAPACIDADE_CAIXINHA
                  ? "Que combinação linda! Sua caixa está completa."
                  : `Escolha mais ${faltam} ${faltam === 1 ? "potinho" : "potinhos"} para preencher a caixa.`}
              </p>
              {etapa > 1 && (
                <p className="dc-gift-occasion">
                  {finalidade} · {apresentacao}
                </p>
              )}
            </aside>

            <div className="dc-stage">
              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  className="dc-panel"
                  key={etapa}
                  initial={movimentoReduzido ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={movimentoReduzido ? undefined : { opacity: 0, x: -18 }}
                  transition={{ duration: 0.22 }}
                  aria-labelledby={`caixinha-stage-title-${etapa}`}
                >
                  {etapa === 1 && (
                    <>
                      <h2 id="caixinha-stage-title-1">Escolha o que vai dentro</h2>
                      <p className="dc-panel-lead">
                        Use os botões + e −. Cada escolha entra na caixa ao lado.
                      </p>
                      <div className="dc-flavor-list">
                        {SABORES_CAIXINHA.map((sabor) => (
                          <article className="dc-flavor-card" key={sabor}>
                            <span
                              className="dc-flavor-emoji"
                              style={{ backgroundColor: CORES_SABORES[sabor] }}
                              aria-hidden="true"
                            >
                              {EMOJIS_SABORES[sabor]}
                            </span>
                            <span className="dc-flavor-text">
                              <strong>Encantos de {sabor}</strong>
                              <small>Potinho individual · 50 ml</small>
                            </span>
                            <div className="dc-qty" role="group" aria-label={`Quantidade de Encantos de ${sabor}`}>
                              <button
                                type="button"
                                onClick={() => removerDoce(sabor)}
                                disabled={!quantidades[sabor]}
                                aria-label={`Remover um potinho de ${sabor}`}
                              >
                                <Minus size={16} aria-hidden="true" />
                              </button>
                              <output aria-label={`${quantidades[sabor]} potinhos de ${sabor}`}>
                                {quantidades[sabor]}
                              </output>
                              <button
                                type="button"
                                onClick={() => adicionarDoce(sabor)}
                                disabled={docesSelecionados.length === CAPACIDADE_CAIXINHA}
                                aria-label={`Adicionar um potinho de ${sabor}`}
                              >
                                <Plus size={16} aria-hidden="true" />
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                      <p className="dc-note" role="note">
                        Ingredientes, alergênicos e tabela nutricional: confirme com a loja antes de pedir se você tem alguma restrição alimentar.
                      </p>
                    </>
                  )}

                  {etapa === 2 && (
                    <>
                      <h2 id="caixinha-stage-title-2">Para quem é esse carinho?</h2>
                      <p className="dc-panel-lead">
                        Escolha a ocasião e a ideia de apresentação. A loja confirma os detalhes antes de produzir.
                      </p>
                      <div className="dc-fields dc-stack">
                        <label>
                          Ocasião
                          <select
                            value={finalidade}
                            onChange={(event) => {
                              const novaFinalidade = FINALIDADES_CAIXINHA.find(
                                (opcao) => opcao === event.target.value,
                              );
                              if (!novaFinalidade) return;
                              setFinalidade(novaFinalidade);
                              setApresentacao(APRESENTACOES_CAIXINHA[novaFinalidade][0]);
                            }}
                          >
                            {FINALIDADES_CAIXINHA.map((opcao) => (
                              <option key={opcao} value={opcao}>{opcao}</option>
                            ))}
                          </select>
                        </label>
                        <fieldset className="dc-fieldset">
                          <legend>Uma ideia para a apresentação</legend>
                          <div className="dc-seg">
                            {APRESENTACOES_CAIXINHA[finalidade].map((opcao) => (
                              <button
                                type="button"
                                key={opcao}
                                aria-pressed={apresentacao === opcao}
                                onClick={() => setApresentacao(opcao)}
                              >
                                {opcao}
                              </button>
                            ))}
                          </div>
                        </fieldset>
                        <label>
                          <span>Nome, mensagem ou detalhes para a loja <em>(opcional)</em></span>
                          <textarea
                            rows={4}
                            maxLength={300}
                            value={mensagem}
                            onChange={(event) => setMensagem(event.target.value)}
                            placeholder="Ex.: nome da equipe, ocasião ou mensagem do cartão"
                          />
                          <small>{mensagem.length}/300 caracteres</small>
                        </label>
                      </div>
                    </>
                  )}

                  {etapa === 3 && (
                    <>
                      <h2 id="caixinha-stage-title-3">Está do jeitinho que imaginou?</h2>
                      <p className="dc-panel-lead">
                        Revise a composição e adicione sua caixinha à cestinha para combinar valores e disponibilidade com a loja.
                      </p>
                      <dl className="dc-review">
                        <div><dt>Ocasião</dt><dd>{finalidade}</dd></div>
                        <div><dt>Apresentação desejada</dt><dd>{apresentacao}</dd></div>
                        <div><dt>Composição</dt><dd>24 potinhos · 50 ml cada</dd></div>
                        {mensagem.trim() && <div><dt>Detalhes para a loja</dt><dd>{mensagem.trim()}</dd></div>}
                      </dl>
                      <ul className="dc-review-flavors">
                        {SABORES_CAIXINHA.filter((sabor) => quantidades[sabor] > 0).map((sabor) => (
                          <li key={sabor}>
                            <span>{EMOJIS_SABORES[sabor]} Encantos de {sabor}</span>
                            <strong>× {quantidades[sabor]}</strong>
                          </li>
                        ))}
                      </ul>
                      <p className="dc-note">
                        Para combinar arte e preparação, solicite com pelo menos 5 dias de antecedência.
                      </p>
                    </>
                  )}
                </motion.section>
              </AnimatePresence>

              {erro && <p className="dc-alert" role="alert">{erro}</p>}

              <div className="dc-actions">
                {etapa > 1 ? (
                  <button className="dc-ghost" type="button" onClick={voltar}>
                    <ArrowLeft size={17} aria-hidden="true" />
                    Voltar
                  </button>
                ) : (
                  <Link className="dc-ghost" href="/cardapio">
                    <ArrowLeft size={17} aria-hidden="true" />
                    Sair da montagem
                  </Link>
                )}
                {etapa < 3 ? (
                  <button
                    className="dc-cta"
                    type="button"
                    onClick={continuar}
                    disabled={etapa === 1 && faltam > 0}
                  >
                    {etapa === 1 ? "Personalizar a ocasião" : "Revisar minha caixa"}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <button className="dc-cta" type="button" onClick={colocarNaCestinha}>
                    <ShoppingBasket size={19} aria-hidden="true" />
                    Colocar na cestinha
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
