"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Gift, Minus, Plus, ShoppingBasket, Sparkles } from "lucide-react";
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
  Pêssego: "#f6b17c",
  Morango: "#e97891",
  "Frutas Vermelhas": "#a65a7c",
  Suspiro: "#e9c9d3",
  Ameixa: "#9b6b9f",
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
      <div className="cardapio caixinha-wizard">
        <header className="cardapio-app-header">
          <Link className="cardapio-home-link" href="/cardapio">
            <ArrowLeft size={17} aria-hidden="true" />
            Voltar à loja
          </Link>
          <Image
            className="cardapio-banner"
            src="/images/logo_chrys.png"
            alt=""
            width={500}
            height={500}
            priority
            sizes="112px"
          />
          <div className="cardapio-app-intro">
            <span className="cardapio-app-kicker">Ateliê de presentes</span>
            <h1 id="caixinha-page-title">Sua caixa, sua história</h1>
            <p>Monte um presente doce, pensado por você em cada detalhe.</p>
          </div>
        </header>

        <main className="cardapio-main caixinha-main" aria-labelledby="caixinha-page-title">
          <div className="caixinha-wizard-intro">
            <span className="caixinha-eyebrow"><Sparkles size={16} aria-hidden="true" /> Uma experiência em 3 etapas</span>
            <p>Caixinha com 24 potinhos de 50 ml, para presentear, celebrar ou agradecer.</p>
          </div>

          <ol className="caixinha-stepper" aria-label="Etapas da montagem da caixinha">
            {ETAPAS.map((item) => (
              <li
                key={item.numero}
                className={etapa === item.numero ? "is-current" : etapa > item.numero ? "is-done" : ""}
                aria-current={etapa === item.numero ? "step" : undefined}
              >
                <span aria-hidden="true">
                  {etapa > item.numero ? <Check size={16} /> : item.numero}
                </span>
                <span>{item.nome}</span>
              </li>
            ))}
          </ol>

          <div className="caixinha-workbench">
            <aside className="caixinha-preview-card" aria-label="Prévia animada da sua caixinha">
              <div className="caixinha-preview-heading">
                <div>
                  <span className="caixinha-eyebrow">Em tempo real</span>
                  <h2>Sua caixinha</h2>
                </div>
                <span className="caixinha-counter">{docesSelecionados.length}/{CAPACIDADE_CAIXINHA}</span>
              </div>

              <motion.div
                className="caixinha-gift-box"
                animate={movimentoReduzido ? undefined : { y: [0, -4, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="caixinha-box-lid">
                  <span>Doces da Chrys</span>
                  <Gift size={18} aria-hidden="true" />
                </div>
                <div className="caixinha-box-grid" role="img" aria-label={`${docesSelecionados.length} de 24 potinhos escolhidos`}>
                  {Array.from({ length: CAPACIDADE_CAIXINHA }, (_, indice) => {
                    const sabor = docesSelecionados[indice];
                    return (
                      <div className={`caixinha-box-slot${sabor ? " is-filled" : ""}`} key={indice}>
                        <AnimatePresence initial={false} mode="wait">
                          {sabor && (
                            <motion.span
                              key={`${indice}-${sabor}`}
                              className="caixinha-box-sweet"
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
                <div className="caixinha-box-ribbon" aria-hidden="true" />
              </motion.div>

              <div className="caixinha-preview-caption" role="status" aria-live="polite">
                {docesSelecionados.length === CAPACIDADE_CAIXINHA
                  ? "Que combinação linda! Sua caixa está completa."
                  : `Escolha mais ${faltam} ${faltam === 1 ? "potinho" : "potinhos"} para preencher a caixa.`}
              </div>
              <p className="caixinha-preview-occasion">
                <Sparkles size={15} aria-hidden="true" />
                {etapa === 1 ? "Um presente começa pelo sabor" : `${finalidade} · ${apresentacao}`}
              </p>
            </aside>

            <div className="caixinha-stage">
              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  className="caixinha-stage-panel"
                  key={etapa}
                  initial={movimentoReduzido ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={movimentoReduzido ? undefined : { opacity: 0, x: -18 }}
                  transition={{ duration: 0.22 }}
                  aria-labelledby={`caixinha-stage-title-${etapa}`}
                >
                  {etapa === 1 && (
                    <>
                      <span className="caixinha-eyebrow">Etapa 1 · Curadoria de sabores</span>
                      <h2 id="caixinha-stage-title-1">Escolha o que vai dentro</h2>
                      <p className="caixinha-stage-description">
                        Use os botões + e −. Cada escolha entra na caixa animada ao lado.
                      </p>
                      <div className="caixinha-flavor-list">
                        {SABORES_CAIXINHA.map((sabor) => (
                          <article className="caixinha-flavor-card" key={sabor}>
                            <span
                              className="caixinha-flavor-emoji"
                              style={{ backgroundColor: CORES_SABORES[sabor] }}
                              aria-hidden="true"
                            >
                              {EMOJIS_SABORES[sabor]}
                            </span>
                            <span className="caixinha-flavor-name">
                              <strong>Encantos de {sabor}</strong>
                              <small>Potinho individual · 50 ml</small>
                            </span>
                            <div className="caixinha-quantity-control" role="group" aria-label={`Quantidade de Encantos de ${sabor}`}>
                              <button
                                type="button"
                                onClick={() => removerDoce(sabor)}
                                disabled={!quantidades[sabor]}
                                aria-label={`Remover um potinho de ${sabor}`}
                              >
                                <Minus size={16} aria-hidden="true" />
                              </button>
                              <output aria-label={`${quantidades[sabor]} potinhos de ${sabor}`}>{quantidades[sabor]}</output>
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
                      <p className="caixinha-food-note" role="note">
                        Ingredientes, alergênicos e tabela nutricional: confirme com a loja antes de pedir se você tem alguma restrição alimentar.
                      </p>
                    </>
                  )}

                  {etapa === 2 && (
                    <>
                      <span className="caixinha-eyebrow">Etapa 2 · Seu toque especial</span>
                      <h2 id="caixinha-stage-title-2">Para quem é esse carinho?</h2>
                      <p className="caixinha-stage-description">
                        Escolha a ocasião e a ideia de apresentação. A loja confirma os detalhes antes de produzir.
                      </p>
                      <label className="caixinha-field">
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
                      <fieldset className="caixinha-presentation-fieldset">
                        <legend>Uma ideia para a apresentação</legend>
                        <div className="caixinha-presentation-list">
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
                      <label className="caixinha-field">
                        Nome, mensagem ou detalhes para a loja <span>(opcional)</span>
                        <textarea
                          rows={4}
                          maxLength={300}
                          value={mensagem}
                          onChange={(event) => setMensagem(event.target.value)}
                          placeholder="Ex.: nome da equipe, ocasião ou mensagem do cartão"
                        />
                        <small>{mensagem.length}/300 caracteres</small>
                      </label>
                    </>
                  )}

                  {etapa === 3 && (
                    <>
                      <span className="caixinha-eyebrow">Etapa 3 · Um último olhar</span>
                      <h2 id="caixinha-stage-title-3">Está do jeitinho que imaginou?</h2>
                      <p className="caixinha-stage-description">
                        Revise a composição e adicione sua caixinha à cestinha para combinar valores e disponibilidade com a loja.
                      </p>
                      <div className="caixinha-review-card">
                        <div><span>Ocasião</span><strong>{finalidade}</strong></div>
                        <div><span>Apresentação desejada</span><strong>{apresentacao}</strong></div>
                        <div><span>Composição</span><strong>24 potinhos · 50 ml cada</strong></div>
                        {mensagem.trim() && <div><span>Detalhes para a loja</span><strong>{mensagem.trim()}</strong></div>}
                      </div>
                      <ul className="caixinha-review-flavors">
                        {SABORES_CAIXINHA.filter((sabor) => quantidades[sabor] > 0).map((sabor) => (
                          <li key={sabor}>
                            <span>{EMOJIS_SABORES[sabor]} Encantos de {sabor}</span>
                            <strong>× {quantidades[sabor]}</strong>
                          </li>
                        ))}
                      </ul>
                      <p className="caixinha-deadline-note">
                        Para combinar arte e preparação, solicite com pelo menos 5 dias de antecedência.
                      </p>
                    </>
                  )}
                </motion.section>
              </AnimatePresence>

              {erro && <p className="caixinha-error" role="alert">{erro}</p>}

              <div className="caixinha-stage-actions">
                {etapa > 1 ? (
                  <button className="caixinha-back-button" type="button" onClick={voltar}>
                    <ArrowLeft size={17} aria-hidden="true" />
                    Voltar
                  </button>
                ) : (
                  <Link className="caixinha-back-button" href="/cardapio">
                    <ArrowLeft size={17} aria-hidden="true" />
                    Sair da montagem
                  </Link>
                )}
                {etapa < 3 ? (
                  <motion.button
                    className="caixinha-primary-button"
                    type="button"
                    onClick={continuar}
                    whileHover={movimentoReduzido ? undefined : { y: -2 }}
                    whileTap={movimentoReduzido ? undefined : { scale: 0.98 }}
                    disabled={etapa === 1 && faltam > 0}
                  >
                    {etapa === 1 ? "Personalizar a ocasião" : "Revisar minha caixa"}
                    <ArrowRight size={18} aria-hidden="true" />
                  </motion.button>
                ) : (
                  <motion.button
                    className="caixinha-primary-button caixinha-add-button"
                    type="button"
                    onClick={colocarNaCestinha}
                    whileHover={movimentoReduzido ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={movimentoReduzido ? undefined : { scale: 0.97 }}
                  >
                    <ShoppingBasket size={19} aria-hidden="true" />
                    Colocar na cestinha
                    <ArrowRight size={18} aria-hidden="true" />
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
