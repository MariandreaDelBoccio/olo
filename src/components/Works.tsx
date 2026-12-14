import { useEffect, useRef, useState } from "react";
import { img } from "../hooks";
import { lookAt } from "../gaze";

/** Her pieces, pinned to the wall with a bit of tape. Filter, open, look. */

type Tag = "Bodas" | "Retratos" | "Láminas" | "Tarjetas" | "Viñetas";
type Work = { id: string; src: string; title: string; tag: Tag; alt: string; w: number; h: number };

const WORKS: Work[] = [
  { id: "invite", src: "invite-orig", title: "Invitación de boda · Buenos Aires", tag: "Bodas", alt: "Invitaciones de boda ilustradas con edificios de Buenos Aires y sello de lacre", w: 900, h: 1147 },
  { id: "pets", src: "pets-color", title: "Retrato con mascotas", tag: "Retratos", alt: "Dos personas en un banco con dos gatos en brazos y un perro sentado delante", w: 900, h: 998 },
  { id: "madrid", src: "madrid-orig", title: "Lámina · Madrid", tag: "Láminas", alt: "Lámina enmarcada con edificios de Madrid y una bicicleta", w: 900, h: 957 },
  { id: "scarf", src: "scarf", title: "Pañuelo de boda", tag: "Bodas", alt: "Una invitada sostiene un pañuelo ilustrado con dibujos en una boda", w: 438, h: 470 },
  { id: "mama", src: "mama", title: "Tarjeta · Para ti, mamá", tag: "Tarjetas", alt: "Tarjeta con una persona que lleva un gran ramo de flores y una etiqueta: para ti, mamá", w: 900, h: 1120 },
  { id: "family", src: "family-color", title: "Retrato de familia", tag: "Retratos", alt: "Retrato ilustrado de una familia de tres", w: 900, h: 970 },
  { id: "caracas", src: "caracas", title: "Lámina · Caracas", tag: "Láminas", alt: "Lámina de Caracas en azul noche junto a una cama", w: 438, h: 584 },
  { id: "hen", src: "hen", title: "Felicitación de Navidad", tag: "Tarjetas", alt: "Gallina ilustrada junto a un regalo rojo y ramas verdes", w: 438, h: 438 },
  { id: "pemento", src: "pemento", title: "Pemento ben feito", tag: "Láminas", alt: "Tres pimientos verdes con el texto: uns dan susto e outros respecto", w: 438, h: 584 },
  { id: "hug", src: "hug", title: "Retrato de pareja", tag: "Retratos", alt: "Unas manos sostienen una lámina con una pareja abrazada", w: 438, h: 584 },
  { id: "cards", src: "cards", title: "Tarjetas ilustradas", tag: "Tarjetas", alt: "Tarjetas ilustradas con un bosque de noche y un pequeño caballete de madera", w: 438, h: 584 },
  { id: "comic", src: "comic", title: "Viñeta", tag: "Viñetas", alt: "Viñeta en línea: algunos tienen trabajo nuevo, otros casa propia. ¿Yo? Tengo michelines.", w: 438, h: 524 },
];

const TAGS: ("Todo" | Tag)[] = ["Todo", "Bodas", "Retratos", "Láminas", "Tarjetas", "Viñetas"];
// a hand-pinned wall is never straight
const TILT = [-2.2, 1.6, -0.8, 2.4, -1.6, 0.9, -2.6, 1.8, -1.1, 2.1, -0.6, 1.3];

export function Works() {
  const [tag, setTag] = useState<(typeof TAGS)[number]>("Todo");
  const [open, setOpen] = useState<Work | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = WORKS.filter((w) => tag === "Todo" || w.tag === tag);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <div className="chips" role="group" aria-label="Filtrar por tipo">
        {TAGS.map((t) => (
          <button key={t} className={tag === t ? "is-on" : ""} aria-pressed={tag === t} onClick={() => setTag(t)}>
            {t}
          </button>
        ))}
      </div>
      <ul className="wall">
        {shown.map((w) => (
          <li key={w.id} style={{ ["--tilt" as string]: `${TILT[WORKS.indexOf(w)]}deg` }}>
            <button
              className="pin"
              onClick={() => setOpen(w)}
              onPointerEnter={(e) => lookAt(e.currentTarget)}
              onPointerLeave={() => lookAt(null)}
              onFocus={(e) => lookAt(e.currentTarget)}
              onBlur={() => lookAt(null)}
            >
              <span className="tape" aria-hidden="true" />
              <img src={img(w.src)} alt={w.alt} width={w.w} height={w.h} loading="lazy" />
              <span className="pin-cap">
                {w.title} <em>{w.tag}</em>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="lightbox" onClose={() => setOpen(null)} onClick={(e) => e.target === dialog.current && setOpen(null)}>
        {open && (
          <figure>
            <img src={img(open.src)} alt={open.alt} width={open.w} height={open.h} />
            <figcaption>
              <span>{open.title}</span>
              <button className="pill ghost" onClick={() => setOpen(null)} autoFocus>
                Cerrar
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
