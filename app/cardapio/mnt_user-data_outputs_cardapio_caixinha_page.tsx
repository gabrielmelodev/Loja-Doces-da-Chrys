import type { Metadata } from "next";
import ConstrutorCaixinha from "./construtor-caixinha";
import { classesFontes } from "../fontes";
import "../cardapio.css";

export const metadata: Metadata = {
  title: "Monte sua caixinha · Doces da Chrys",
  description:
    "Escolha os sabores, personalize a apresentação e monte uma caixinha de 24 potinhos para presentear.",
};

export default function CaixinhaPage() {
  return (
    <div className={classesFontes}>
      <ConstrutorCaixinha />
    </div>
  );
}
