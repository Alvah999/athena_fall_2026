import React, { useState, useEffect } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

const PRODUCTS = [
  {
    id: 1,
    name: "Minimalist Ceramic Mug",
    category: "Kitchen",
    price: "$28",
    img: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 2,
    name: "Linen Everyday Tote",
    category: "Accessories",
    price: "$42",
    img: "https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 3,
    name: "Matte Desk Lamp",
    category: "Workspace",
    price: "$85",
    img: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: 4,
    name: "Soy & Cedarwood Candle",
    category: "Home",
    price: "$24",
    img: "https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=800&q=80",
  },
];

// Pre-calculated burst vectors for the radial explosion particles
const BURST_PARTICLES = Array.from({ length: 18 }).map((_, i) => {
  const angle = (i / 18) * 360;
  const distance = 180 + (i % 3) * 95;
  const size = 6 + (i % 4) * 4;
  return { id: i, angle, distance, size };
});

export default function Hero() {
  // Gate states: "sealed" -> "detonating" -> "opened"
  const [gateState, setGateState] = useState("sealed");

  useEffect(() => {
    const alreadyOpened = sessionStorage.getItem("store_boom_opened");
    if (alreadyOpened) {
      setGateState("opened");
    }
  }, []);

  const triggerBoom = () => {
    if (gateState !== "sealed") return;
    setGateState("detonating");
    sessionStorage.setItem("store_boom_opened", "true");

    // Remove the overlay from DOM right after the blast finishes
    setTimeout(() => {
      setGateState("opened");
    }, 950);
  };

  // Allow pressing Enter or Space to detonate when sealed
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gateState === "sealed" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        triggerBoom();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gateState]);

  function scrollToShop() {
    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  const isRevealed = gateState === "detonating" || gateState === "opened";

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-neutral-900 selection:bg-neutral-900 selection:text-white">
      {/* Custom Keyframes for the Full-Page Immersive Boom */}
      <style>{`
        @keyframes portalBlast {
          0% {
            clip-path: circle(100% at 50% 50%);
            opacity: 1;
            transform: scale(1);
          }
          35% {
            opacity: 1;
          }
          100% {
            clip-path: circle(0% at 50% 50%);
            opacity: 0;
            transform: scale(1.12);
          }
        }

        @keyframes shockwaveExpand {
          0% {
            transform: translate(-50%, -50%) scale(0.15);
            opacity: 0.9;
            border-width: 14px;
          }
          100% {
            transform: translate(-50%, -50%) scale(3.5);
            opacity: 0;
            border-width: 1px;
          }
        }

        @keyframes pageRecoil {
          0% {
            transform: scale(0.92);
            filter: blur(8px);
          }
          55% {
            transform: scale(1.012);
            filter: blur(0px);
          }
          100% {
            transform: scale(1);
            filter: blur(0px);
          }
        }

        @keyframes particleFly {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(var(--angle)) translateX(0px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--angle)) translateX(var(--dist)) scale(0.2);
          }
        }

        @keyframes staggerRise {
          0% {
            opacity: 0;
            transform: translateY(26px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-portal-blast {
          animation: portalBlast 0.85s cubic-bezier(0.7, 0, 0.2, 1) forwards;
        }
        .animate-shockwave-ring {
          animation: shockwaveExpand 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-page-recoil {
          animation: pageRecoil 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-particle {
          animation: particleFly 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .stagger-1 { animation: staggerRise 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.18s both; }
        .stagger-2 { animation: staggerRise 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.28s both; }
        .stagger-3 { animation: staggerRise 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.38s both; }
      `}</style>

      {/* =========================================================
          1. FULL-PAGE GRAND OPENING SEAL & BOOM OVERLAY (BEIGE THEME)
         ========================================================= */}
      {gateState !== "opened" && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F0EDE6] text-neutral-900 ${
            gateState === "detonating" ? "pointer-events-none animate-portal-blast" : ""
          }`}
        >
          {/* Warm beige ambient glow behind the trigger */}
          <div className="pointer-events-none absolute h-[440px] w-[440px] rounded-full bg-amber-900/10 blur-3xl" />

          {/* Center Launch Seal */}
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-neutral-900/15 bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-muted backdrop-blur-md">
              <Sparkles size={14} className="text-amber-700" />
              Shelf
            </span>

            <h2 className="font-display max-w-2xl text-4xl font-bold tracking-tight text-neutral-900 sm:text-6xl">
              The Everyday Collection is Live.
            </h2>

            {/* Detonator Trigger Button */}
            <button
              onClick={triggerBoom}
              className="group relative mt-9 inline-flex items-center gap-3 overflow-hidden rounded-full bg-neutral-900 px-9 py-4 text-base font-semibold text-[#FAF9F6] shadow-[0_14px_40px_rgba(23,23,23,0.18)] transition-all duration-300 hover:scale-105 hover:bg-neutral-800 hover:shadow-[0_18px_50px_rgba(23,23,23,0.26)] active:scale-95"
            >
              <span>Enter Store</span>
              <ArrowUpRight
                size={20}
                className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </button>

            <span className="mt-4 text-xs text-muted">
              Click or press{" "}
              <kbd className="rounded border border-neutral-900/15 bg-white/70 px-1.5 py-0.5 font-medium text-neutral-900">
                Enter
              </kbd>{" "}
              to unbox
            </span>
          </div>
        </div>
      )}

      {/* Shockwave Ring & Radial Burst Particles (Fires on Detonation) */}
      {gateState === "detonating" && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {/* Expanding Shockwave */}
          <div className="animate-shockwave-ring absolute left-1/2 top-1/2 h-64 w-64 rounded-full border-amber-700/60" />
          <div
            style={{ animationDelay: "0.08s" }}
            className="animate-shockwave-ring absolute left-1/2 top-1/2 h-48 w-48 rounded-full border-neutral-900/50"
          />

          {/* Radial Burst Shards */}
          {BURST_PARTICLES.map((p) => (
            <span
              key={p.id}
              style={{
                width: `${p.size}px`,
                height: `${p.size}px`,
                "--angle": `${p.angle}deg`,
                "--dist": `${p.distance}px`,
              }}
              className="animate-particle absolute left-1/2 top-1/2 rounded-full bg-amber-700/80 shadow-[0_0_12px_rgba(180,83,9,0.45)]"
            />
          ))}
        </div>
      )}

      {/* =========================================================
          2. MAIN STOREFRONT CONTENT (RECOILS INTO VIEW ON BOOM)
         ========================================================= */}
      <div
        className={`mx-auto max-w-7xl bg-[var(--color-paper)] px-4 sm:px-6 lg:px-8 ${
          gateState === "detonating" ? "animate-page-recoil" : ""
        }`}
      >
        {/* Your Hero Component (Integrated with the Boom Sequence) */}
        <section
          className={`my-4 grid overflow-hidden rounded-3xl bg-[#F0EDE6] md:grid-cols-2 ${
            isRevealed ? "stagger-2" : "opacity-0"
          }`}
        >
          <div className="flex flex-col items-start justify-center p-8 md:p-12 lg:p-16">
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">
              The Everyday Collection
            </p>

            <h1 className="font-display text-4xl font-bold leading-tight text-neutral-900 md:text-5xl lg:text-6xl">
              Find your everyday favorites.
            </h1>

            <p className="mt-5 max-w-sm leading-relaxed text-muted">
              Discover little things that make everyday life better.
            </p>

            <button
              onClick={scrollToShop}
              className="group mt-8 flex items-center gap-3 rounded-full bg-neutral-900 px-7 py-3.5 font-semibold text-white transition hover:scale-105 hover:bg-neutral-800 active:scale-95"
            >
              Shop now
              <ArrowUpRight
                size={18}
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          </div>

          <div className="overflow-hidden">
            <img
              src="https://public.readdy.ai/ai/img_res/459007ab38a8a0bd6f82baf7ba9c15b0.jpg"
              alt="Everyday collection"
              className={`h-72 w-full object-cover transition-transform duration-1000 ease-out md:h-full ${
                isRevealed ? "scale-100" : "scale-125"
              }`}
            />
          </div>
        </section>

        {/* Product Grid Section */}
        <section
          id="shop"
          className={`py-16 ${isRevealed ? "stagger-3" : "opacity-0"}`}
        >
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                Launch Edition
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Featured Essentials
              </h2>
            </div>
            <span className="text-sm text-muted">4 items</span>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTS.map((product) => (
              <div
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100">
                  <img
                    src={product.img}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="mt-4 flex flex-1 flex-col justify-between px-1 pb-1">
                  <div>
                    <p className="text-xs text-muted">{product.category}</p>
                    <h3 className="mt-0.5 font-semibold text-neutral-900">
                      {product.name}
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-bold text-neutral-900">{product.price}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}