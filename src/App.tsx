import { useEffect, useRef, useState } from "react";
import { Logo } from "./components/Logo";
import { Reveal } from "./components/Reveal";
import { TryIt } from "./components/TryIt";
import { Walker } from "./components/Walker";
import { Works } from "./components/Works";
import { CONTACT } from "./contact";
import { wink } from "./gaze";
import { img, useMedia } from "./hooks";

const SERVICES = [
  { name: "Invitaciones", text: "Dibujadas a partir de vuestra historia: vuestros lugares, vuestra ciudad, vuestros detalles.", src: "invite-orig" },
  { name: "Tarjetas de boda", text: "Para que cada detalle del día también cuente quiénes sois.", src: "scarf" },
  { name: "Libros personalizados", text: "Un libro ilustrado que solo existe para una persona.", src: "cards" },
  { name: "Productos personalizados", text: "Tote bags, pegatinas y camisetas con dibujos hechos para ti.", src: "hen" },
  { name: "Decoración mural interior", text: "Ilustración que sale del papel y se queda en la pared.", src: "caracas" },
  { name: "Diseños personalizados", text: "Retratos, láminas y todo lo que se te ocurra.", src: "pets-color" },
];

const STEPS = [
  { n: "Me cuentas", t: "Qué quieres, para quién y para cuándo. Por mensaje, sin formularios eternos." },
  { n: "Boceto", t: "Te enseño la primera línea para que digas qué cambiarías." },
  { n: "Color", t: "Cuando el dibujo te convence, llega el color y los últimos detalles." },
  { n: "Tu pieza", t: "Lista para imprimir, regalar, enviar o colgar en la pared." },
];

const MOBILE = window.matchMedia("(max-width: 899px)");

const go = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

function Services({ head }: { head: React.ReactNode }) {
  // with a mouse the line you point at is underlined; on a phone, the one crossing the middle of the screen
  const touch = useMedia("(hover: none)");
  const [active, setActive] = useState(touch ? -1 : 0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = list.current ? [...list.current.children] : [];
    if (!touch || !items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(items.indexOf(e.target));
      },
      { rootMargin: "-42% 0px -42% 0px" },
    );
    items.forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, [touch]);
  return (
    <>
      <div className="svc-side">
        {head}
        {/* the piece behind the service you point at, pinned under the title */}
        <figure className="svc-preview" aria-hidden="true">
          <span className="tape" />
          {SERVICES.map((s, i) => (
            <img key={s.src} src={img(s.src)} alt="" className={i === active ? "is-on" : ""} loading="lazy" />
          ))}
        </figure>
      </div>
      <ol className="svc-list" ref={list}>
        {SERVICES.map((s, i) => (
          <li key={s.name} className={i === active ? "is-on" : ""} onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}>
            <span className="svc-n" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3>
                {s.name}
                <svg className="doodle" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 14 C 60 4, 120 18, 180 9 S 270 6, 297 12" />
                </svg>
              </h3>
              <p>{s.text}</p>
            </div>
            <img className="svc-thumb" src={img(s.src)} alt="" loading="lazy" />
          </li>
        ))}
      </ol>
    </>
  );
}

export function App() {
  const [scrolled, setScrolled] = useState(false);
  // one pair of eyes at a time: the big logo owns the top, the small one takes over after
  const [heroLogo, setHeroLogo] = useState(true);
  // the footer logo sleeps, and wakes up when you reach the end
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    const big = document.querySelector(".hero-logo");
    const foot = document.querySelector(".foot");
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        // (on phones the header logo is always there: see the morph below)
        if (e.target === big) setHeroLogo(e.isIntersecting);
        if (e.target === foot) {
          window.clearTimeout(wake);
          wake = window.setTimeout(() => setAwake(e.isIntersecting), e.isIntersecting ? 700 : 0);
        }
      }
    }, { threshold: 0.5 });
    let wake = 0;
    if (big) io.observe(big);
    if (foot) io.observe(foot);
    return () => {
      io.disconnect();
      window.clearTimeout(wake);
    };
  }, []);
  // On phones there is a single logo: the header one starts big, exactly where the hero
  // logo would be (that one stays as an invisible placeholder), and shrinks into the header
  // as you scroll. No hand-over, so nothing jumps. Here we only measure the start; the
  // animation itself is CSS on the scroll timeline (styles.css), run by the browser in
  // step with the finger. Browsers without scroll timelines get the same thing from JS.
  // The logo is drawn at its big size and only ever scaled DOWN: scaling a small one up
  // makes Safari stretch a 62px bitmap, which looks blurry.
  const mobile = useMedia(MOBILE.media);
  useEffect(() => {
    const hero = document.querySelector<SVGSVGElement>(".hero-logo");
    const note = document.querySelector<HTMLElement>(".hero-note");
    const slot = document.querySelector<HTMLElement>(".hdr-logo");
    const logo = slot?.querySelector<SVGSVGElement>("svg");
    if (!mobile || !hero || !slot || !logo) return;
    const native = CSS.supports("animation-timeline: scroll()");
    const v = { dx: 0, dy: 0, ks: 1, dist: 1 };
    let raf = 0;
    const update = () => {
      raf = 0;
      if (native) return;
      // same soft landing as the CSS curve
      const q = (1 - Math.min(1, Math.max(0, window.scrollY / v.dist))) ** 1.5;
      logo.style.transform = `translate(${v.dx * q}px, ${v.dy * q}px) scale(${v.ks + (1 - v.ks) * q})`;
      if (note) note.style.opacity = String(Math.max(0, 1 - (1 - q) * 2.5));
    };
    const measure = () => {
      const r = hero.getBoundingClientRect();
      const top0 = r.top + window.scrollY;
      // where the small logo ends up: the slot's content box, in the fixed header
      const x1 = slot.offsetLeft;
      const y1 = slot.offsetTop + parseFloat(getComputedStyle(slot).paddingTop);
      v.ks = slot.clientWidth / r.width;
      v.dx = r.left - x1;
      v.dy = top0 - y1;
      // the morph lasts as long as it takes the page to bring the logo up to the header
      v.dist = Math.max(1, v.dy);
      slot.style.setProperty("--w0", `${r.width}px`);
      slot.style.setProperty("--dx", `${v.dx}px`);
      slot.style.setProperty("--dy", `${v.dy}px`);
      slot.style.setProperty("--ks", String(v.ks));
      document.documentElement.style.setProperty("--morph", `${v.dist}px`);
      update();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    measure();
    // web fonts change the hero's height, and so where the logo starts
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      logo.style.transform = "";
      if (note) note.style.opacity = "";
    };
  }, [mobile]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const mail = CONTACT.email ? `mailto:${CONTACT.email}` : "#contacto";

  return (
    <>
      <header className={`hdr${scrolled ? " is-scrolled" : ""}${heroLogo ? " hide-logo" : ""}`}>
        <a href="#top" onClick={go("top")} className="hdr-logo" aria-label="OLO, inicio">
          <Logo pupils />
        </a>
        <nav aria-label="Secciones">
          <a href="#trabajos" onClick={go("trabajos")}>Trabajos</a>
          <a href="#pruebalo" onClick={go("pruebalo")}>Pruébalo</a>
          <a href="#servicios" onClick={go("servicios")}>Qué hago</a>
        </nav>
        <a className="pill small" href="#contacto" onClick={go("contacto")} onPointerEnter={wink}>
          Escríbeme
        </a>
      </header>

      <main>
        <section className="hero" id="top">
          <div className="hero-face">
            <Logo pupils className="hero-logo" label="OLO" />
            <p className="hand hero-note" aria-hidden="true">
              sí, te está mirando
              <svg viewBox="0 0 80 50" aria-hidden="true">
                <path d="M4 44 C 20 40, 44 30, 60 10 M60 10 L 50 14 M60 10 L 62 21" />
              </svg>
            </p>
          </div>
          <div className="hero-copy">
            <p className="kicker">Ilustración y diseño creativo</p>
            <h1>Materializa tus ideas.</h1>
            <p className="hero-sub">
              En OLO hago diseño creativo, usando ilustraciones para contar historias, transmitir emociones y crear piezas únicas que se adapten a tus necesidades.
            </p>
            <div className="hero-cta">
              <a className="pill" href="#contacto" onClick={go("contacto")} onPointerEnter={wink}>
                Conversemos
              </a>
              <a className="link" href="#trabajos" onClick={go("trabajos")}>
                Ver trabajos <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
          <Walker className="hero-walker" delay={500} />
        </section>

        <section className="line" id="proceso">
          <div className="sec-head">
            <p className="hand sec-kicker">así nace cada pieza</p>
            <h2>Primero, la línea. Después, el color.</h2>
            <p className="sec-lead">Todo empieza con un trazo a mano. Pinta encima con el dedo o con el ratón y mira cómo llega el color.</p>
          </div>
          <Reveal />
        </section>

        <section className="services" id="servicios">
          <Services
            head={
              <div className="sec-head">
                <p className="hand sec-kicker">lo que hago</p>
                <h2>Piezas únicas para momentos que no se repiten.</h2>
              </div>
            }
          />
        </section>

        <section className="tryit" id="pruebalo">
          <div className="sec-head">
            <p className="hand sec-kicker">sin compromiso</p>
            <h2>Pruébalo antes de pedirlo.</h2>
            <p className="sec-lead">Escribe vuestros nombres o vuestra ciudad y mira cómo quedaría. Cuando te guste, me lo mandas tal cual.</p>
          </div>
          <TryIt />
        </section>

        <section className="works" id="trabajos">
          <div className="sec-head">
            <p className="hand sec-kicker">algunas piezas</p>
            <h2>Historias que ya tienen dibujo.</h2>
          </div>
          <Works />
        </section>

        <section className="how" id="como">
          <div className="sec-head">
            <p className="hand sec-kicker">cómo trabajamos</p>
            <h2>De tu idea a tus manos, en cuatro pasos.</h2>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.n}>
                <span className="hand step-n">{i + 1}</span>
                <h3>{s.n}</h3>
                <p>{s.t}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="contact" id="contacto">
          <h2>¿Tienes una mirada única que no encaja con las anteriores?</h2>
          <p className="sec-lead">Cuéntame tu idea y empezamos por la primera línea.</p>
          <div className="contact-ways">
            <a className="pill" href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent("¡Hola OLO! Tengo una idea y me gustaría contártela.")}`} target="_blank" rel="noreferrer" onPointerEnter={wink}>
              Conversemos por WhatsApp
            </a>
            {CONTACT.instagram !== "#" && (
              <a className="pill ghost" href={CONTACT.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            )}
            {CONTACT.email && (
              <a className="pill ghost" href={mail}>
                Correo
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="foot">
        <Logo sleepy={!awake} className="foot-logo" label="OLO" />
        <p>© {new Date().getFullYear()} OLO · Ilustración y diseño creativo</p>
        <p className="foot-credit">
          Web de <a href="https://mariandreadelboccio.github.io/mdb-studio/" target="_blank" rel="noreferrer">AUREA</a>
        </p>
      </footer>
    </>
  );
}
