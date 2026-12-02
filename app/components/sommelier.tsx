"use client";
import { useState } from "react";
import Image from "next/image";

type Cat = { id: string; nome: string; itens: { sabor: string; imagem: string }[] };
const TAGS: Record<string, string[]> = {
  "mousse:Limão": ["citrico", "leve"], "mousse:Morango": ["frutas", "leve"], "mousse:Maracujá": ["citrico", "frutas", "leve"],
  "cheesecake:Morango": ["frutas", "crocante"], "cheesecake:Maracujá": ["citrico", "crocante", "frutas"], "cheesecake:Creme de Ninho": ["doce", "cremoso", "crocante"],
  "pave:Tradicional": ["doce", "cremoso"], "pave:Abacaxi": ["frutas", "cremoso"], "pave:Morango": ["frutas", "doce", "cremoso"],
};
const QUIZ: { q: string; o: [string, string[]][] }[] = [
  { q: "A ceia está quase pronta! Qual clima combina com a sua noite?", o: [["🕯️ Aconchegante e cremosa", ["doce", "cremoso"]], ["❄️ Leve e refrescante", ["citrico", "leve"]], ["🎄 Cheia de frutas", ["frutas"]]] },
  { q: "O Noel abriu a travessa... qual textura ele encontra?", o: [["🥄 Bem cremosa", ["cremoso"]], ["☁️ Leve e aerada", ["leve"]], ["🍪 Com base crocante", ["crocante"]]] },
  { q: "Qual sabor vai ganhar a estrela da noite?", o: [["🍯 Docinho e aconchegante", ["doce"]], ["🍓 Frutado e festivo", ["frutas"]], ["🍋 Azedinho refrescante", ["citrico"]]] },
];

export default function Sommelier({ menu, onPick }: { menu: Cat[]; onPick: (cat: string, flavor: string) => void }) {
  const [tags, setTags] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const done = step >= QUIZ.length;
  let best: { cat: Cat; sabor: string; imagem: string } | null = null;
  if (done) {
    let score = -1;
    for (const cat of menu) for (const it of cat.itens) {
      const s = (TAGS[`${cat.id}:${it.sabor}`] || []).filter((t) => tags.includes(t)).length;
      if (s > score) { score = s; best = { cat, sabor: it.sabor, imagem: it.imagem }; }
    }
  }
  return (
    <section className="sommelier" aria-live="polite">
      <span className="kicker">🎄 Brincadeira da ceia</span>
      <h2>Ajude o Papai Noel a escolher sua sobremesa!</h2>
      {!done ? (
        <>
          <p className="intro">Responda a 3 perguntinhas e descubra qual doce combina com o seu Natal.</p>
          <p className="progress">Rodada {step + 1} de {QUIZ.length}</p>
          <p className="q">{QUIZ[step].q}</p>
          <div className="opts">{QUIZ[step].o.map(([label, t]) => <button key={label} type="button" onClick={() => { setTags((c) => [...c, ...t]); setStep(step + 1); }}>{label}</button>)}</div>
          <div className="dots">{QUIZ.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
        </>
      ) : best && (
        <div className="result">
          <Image src={best.imagem} alt={`${best.cat.nome} de ${best.sabor}`} width={210} height={140} unoptimized />
          <div><small>🎁 Seu doce para a ceia</small><strong>{best.cat.nome} de {best.sabor}</strong>
            <button type="button" className="cta" onClick={() => onPick(best!.cat.id, best!.sabor)}>Colocar na sacola</button>
            <button type="button" className="again" onClick={() => { setTags([]); setStep(0); }}>Brincar de novo</button></div>
        </div>
      )}
    </section>
  );
}
