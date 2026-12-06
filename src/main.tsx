import { createRoot } from "react-dom/client"
import SculptureHero from "./components/ui/liquid-sculpture-hero"

const root = document.getElementById("hero-root")

if (root) {
  createRoot(root).render(
    <SculptureHero
      brand="STUDIO ELOSIA"
      navLinks={[
        { label: "Notre univers", href: "#univers" },
        { label: "Nos offres", href: "#offres" },
        { label: "La méthode", href: "#methode" },
      ]}
      navCta={{ label: "Nous contacter", href: "#contact" }}
      eyebrow="Studio créatif indépendant"
      headline={"Créons\nl’inoubliable."}
      headlineAccent="l’inoubliable."
      body="Sites web. Films de marque. Créations sur mesure."
      primaryCta={{ label: "Imaginer mon projet", href: "#projet" }}
      secondaryCta={{ label: "Voir nos offres", href: "#offres" }}
      hint="Faites bouger la matière"
      hintTouch="Touchez la matière"
      background="#B7CBD9"
      darkBackground="#0B1D2E"
      theme="light"
      themeToggle={false}
      textColor="#17384F"
      accentColor="#365E7A"
      sculptureScale={0.94}
      mobileSculptureScale={0.98}
      interactive
      strength={1.1}
      radius={220}
      particleDensity={window.matchMedia("(pointer: coarse)").matches ? 0.45 : 0.82}
      particleSpread={1.05}
      turbulence={1.1}
      liquid={1.15}
      streaks
      returnSpeed={0.82}
      speed={1.35}
      ambient
      ambientIntensity={window.matchMedia("(pointer: coarse)").matches ? 1.05 : 1.25}
      intro
      backdropText="ELOSIA"
      showCredit={false}
    />
  )
}
