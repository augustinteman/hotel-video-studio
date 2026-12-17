import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [{
    name: "studio-shared-html",
    transformIndexHtml: {
      order: "pre",
      handler(html, { path }) {
        return html.replace(/<!-- studio:(nav|contact|footer) -->/g, (_, name) => {
          const partial = readFileSync(new URL("./partials/" + name + ".html", import.meta.url), "utf8");
          if (name !== "nav" || !["/univers.html", "/methode.html"].includes(path)) return partial;
          return partial.replace('href="' + path + '"', 'aria-current="page" href="' + path + '"');
        });
      }
    }
  }],
  build: { rollupOptions: { input: {
    main: "index.html", univers: "univers.html", methode: "methode.html",
    mineral: "experiences/mineral.html", solaire: "experiences/solaire.html", nocturne: "experiences/nocturne.html"
  } } }
});
