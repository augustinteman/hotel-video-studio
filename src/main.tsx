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
      navCta={{ label: "Parlons de votre projet", href: "#contact" }}
      eyebrow="Studio créatif · Digital & image"
      headline={"Créons\nl’inoubliable."}
      headlineAccent="l’inoubliable."
      body="Des sites vivants. Des films qui se ressentent. Des univers sur mesure, pensés pour révéler votre identité et donner envie de vous choisir."
      primaryCta={{ label: "Imaginer mon projet", href: "#contact" }}
      secondaryCta={{ label: "Voir nos offres", href: "#offres" }}
      hint="Faites bouger la matière"
      hintTouch="Touchez la matière"
      background="#0B1D2E"
      darkBackground="#0B1D2E"
      theme="dark"
      themeToggle={false}
      textColor="#F4F7FA"
      accentColor="#9BB8CE"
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
      returnSpeed={0.95}
      ambient
      ambientIntensity={0.26}
      intro
      backdropText="ELOSIA"
      showCredit={false}
    />
  )
}
