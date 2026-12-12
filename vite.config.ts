import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        home: "index.html",
        about: "about.html",
        contact: "contact.html",
        imprint: "impressum.html",
        privacy: "datenschutz.html",
        terms: "nutzungsbedingungen.html",
        quiz: "quiz.html",
        account: "konto.html",
        certificate: "zertifikat.html",
      },
    },
  },
});
