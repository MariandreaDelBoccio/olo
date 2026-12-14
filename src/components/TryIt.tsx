import { useLayoutEffect, useRef, useState } from "react";
import { CONTACT } from "../contact";
import { img } from "../hooks";

/**
 * Try it before you ask for it: type your names on a real, photographed
 * invitation of hers, or your city, date and line on one of her prints. The
 * order message is written for you.
 */

const fmt = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}.${m}.${y.slice(2)}` : "";
};

function Invitation({ a, b, date }: { a: string; b: string; date: string }) {
  // long names get a smaller pen so they stay on the card
  const k = Math.min(1, 7 / Math.max(6, (a || "Sofía").length + 2, (b || "Manuel").length));
  const names = (
    <>
      <span className="inv-l1">{a || "Sofía"} &amp;</span>
      <span className="inv-l2">{b || "Manuel"}</span>
      <span className="inv-l3">{fmt(date) || "09.09.25"}</span>
    </>
  );
  return (
    <figure className="try-photo inv" style={{ ["--k" as string]: k, ["--ar" as string]: 1100 / 1402 }}>
      <img src={img("invite")} alt="Invitación de boda ilustrada con edificios de Buenos Aires y un sello de lacre azul" width={1100} height={1402} />
      {/* the card behind peeks out at the top right: same names, clipped by the front card */}
      <div className="inv-back" aria-hidden="true">
        <p className="inv-names">{names}</p>
      </div>
      <p className="inv-names inv-front" aria-live="polite">
        {names}
      </p>
    </figure>
  );
}

function Print({ title, date, line }: { title: string; date: string; line: string }) {
  const t = useRef<HTMLParagraphElement>(null);
  // long titles shrink to stay on the paper, like a real layout would
  useLayoutEffect(() => {
    const el = t.current;
    if (!el) return;
    el.style.fontSize = "";
    const max = el.parentElement!.getBoundingClientRect().width * 0.3;
    const w = el.scrollWidth;
    if (w > max) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * max) / w}px`;
  }, [title]);
  return (
    <figure className="try-photo print" style={{ ["--ar" as string]: 1100 / 1170 }}>
      <img src={img("madrid")} alt="Lámina ilustrada de Madrid enmarcada sobre una pared clara" width={1100} height={1170} />
      <p className="pr-title" ref={t} aria-live="polite">
        {(title || "Madrid").toUpperCase()}
      </p>
      <p className="pr-date">{fmt(date) || "10.04.16"}</p>
      <p className="pr-line">“{line || "Todo es más bello desde que te conocí"}”</p>
    </figure>
  );
}

export function TryIt() {
  const [mode, setMode] = useState<"inv" | "print">("inv");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [line, setLine] = useState("");
  const [copied, setCopied] = useState(false);

  const msg =
    mode === "inv"
      ? `¡Hola OLO! Me encantaría una invitación de boda ilustrada.\nNombres: ${a || "…"} y ${b || "…"}\nFecha: ${fmt(date) || "…"}`
      : `¡Hola OLO! Me encantaría una lámina ilustrada.\nCiudad: ${title || "Madrid"}\nFecha: ${fmt(date) || "…"}\nFrase: ${line || "…"}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked: the WhatsApp button still carries the text */
    }
  };

  return (
    <div className="try">
      <div className="try-tabs" role="tablist" aria-label="Qué quieres probar">
        <button role="tab" aria-selected={mode === "inv"} className={mode === "inv" ? "is-on" : ""} onClick={() => setMode("inv")}>
          Invitación de boda
        </button>
        <button role="tab" aria-selected={mode === "print"} className={mode === "print" ? "is-on" : ""} onClick={() => setMode("print")}>
          Lámina de tu ciudad
        </button>
      </div>

      <div className="try-body">
        {mode === "inv" ? <Invitation a={a} b={b} date={date} /> : <Print title={title} date={date} line={line} />}

        <form className="try-form" onSubmit={(e) => e.preventDefault()}>
          {mode === "inv" ? (
            <>
              <label>
                <span>Un nombre</span>
                <input value={a} onChange={(e) => setA(e.target.value.slice(0, 14))} placeholder="Sofía" autoComplete="off" />
              </label>
              <label>
                <span>Y el otro</span>
                <input value={b} onChange={(e) => setB(e.target.value.slice(0, 14))} placeholder="Manuel" autoComplete="off" />
              </label>
            </>
          ) : (
            <>
              <label>
                <span>Ciudad</span>
                <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 18))} placeholder="Madrid" autoComplete="off" />
              </label>
              <label className="wide">
                <span>Vuestra frase</span>
                <input value={line} onChange={(e) => setLine(e.target.value.slice(0, 48))} placeholder="Todo es más bello desde que te conocí" autoComplete="off" />
              </label>
            </>
          )}
          <label>
            <span>La fecha</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <div className="try-send">
            <a className="pill" href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
              Pídela así
            </a>
            <button type="button" className="pill ghost" onClick={copy}>
              {copied ? "¡Copiado!" : "Copiar mensaje"}
            </button>
          </div>
          <p className="try-note">
            {mode === "inv"
              ? "Es una vista previa. La invitación de verdad se dibuja a mano, con vuestros lugares y vuestros detalles."
              : "Es una vista previa sobre la lámina de Madrid. La tuya llevaría tu ciudad, dibujada a mano."}
          </p>
        </form>
      </div>
    </div>
  );
}
