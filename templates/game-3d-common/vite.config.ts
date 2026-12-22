import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Cache Three.js separately from game code and split its core and WebGL modules.
          groups: [{ name: "three", test: /[\\/]node_modules[\\/]three[\\/]/, maxSize: 500_000 }],
        },
      },
    },
  },
});
