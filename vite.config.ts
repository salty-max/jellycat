import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { buildDefine } from "./scripts/build-facts";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  // The build's commit, time and credits (app/core/build.ts).
  define: buildDefine(import.meta.dirname),
});
