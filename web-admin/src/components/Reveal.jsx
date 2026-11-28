import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "../lib/animation";

// Semua elemen ber-atribut data-reveal di dalam <RevealScope> muncul (fade + naik) saat di-scroll ke layar.
// Elemen yang masuk layar bersamaan dimunculkan bergiliran (stagger) lewat ScrollTrigger.batch.
// data-reveal="left" / "right" / "scale" untuk variasi arah.
const FROM = {
  up: { y: 36 },
  left: { x: -40 },
  right: { x: 40 },
  scale: { scale: 0.92, y: 20 },
};

export function RevealScope({ as: Tag = "div", children, ...props }) {
  const scope = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const items = gsap.utils.toArray("[data-reveal]", scope.current);
        items.forEach((el) => gsap.set(el, { autoAlpha: 0, ...(FROM[el.dataset.reveal] ?? FROM.up) }));

        const reveal = (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.09,
            // lepas transform inline setelah selesai, supaya efek hover CSS (mis. .tk-lift) tetap jalan
            clearProps: "transform,opacity,visibility",
          });

        ScrollTrigger.batch(items, {
          start: "top 88%",
          once: true,
          onEnter: reveal,
          // jaga-jaga bila halaman "melompat" melewati elemen (mis. klik Hubungi Kami) -> tetap dimunculkan
          onLeave: reveal,
          onEnterBack: reveal,
        });
      });
    },
    { scope }
  );

  return (
    <Tag ref={scope} {...props}>
      {children}
    </Tag>
  );
}

// Angka yang "berjalan" dari 0 saat terlihat, mis. "182rb" -> 0rb ... 182rb, "4.8/5" -> 0.0/5 ... 4.8/5
export function CountUp({ value, className }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const match = String(value).match(/^(\d+(?:[.,]\d+)?)(.*)$/);
      if (!match) return;
      const [, numText, suffix] = match;
      const target = parseFloat(numText.replace(",", "."));
      const decimals = (numText.split(/[.,]/)[1] ?? "").length;
      const separator = numText.includes(",") ? "," : ".";

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const counter = { n: 0 };
        const render = () => {
          ref.current.textContent = counter.n.toFixed(decimals).replace(".", separator) + suffix;
        };
        render();
        gsap.to(counter, {
          n: target,
          duration: 1.8,
          ease: "power2.out",
          onUpdate: render,
          scrollTrigger: { trigger: ref.current, start: "top 90%", once: true },
        });
        return () => {
          if (ref.current) ref.current.textContent = value;
        };
      });
    },
    { dependencies: [value] }
  );

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
