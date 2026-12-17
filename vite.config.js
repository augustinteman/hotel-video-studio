import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [{
    name: "studio-shared-html",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(/<!-- studio:(nav|contact|footer) -->/g, (_, name) => {
          return readFileSync(new URL("./partials/" + name + ".html", import.meta.url), "utf8");
        });
      }
    }
  }],
  build: { rollupOptions: { input: {
    main: "index.html",
    mineral: "experiences/mineral.html", solaire: "experiences/solaire.html", nocturne: "experiences/nocturne.html"
  } } }
});
