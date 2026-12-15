import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        review: resolve(__dirname, "review/index.html"),
        orderTzlilim: resolve(__dirname, "order/villa-tzlilim/index.html"),
        orderEruham: resolve(__dirname, "order/eruham/index.html"),
        approveTzlilim: resolve(__dirname, "approve/villa-tzlilim/index.html"),
      },
    },
  },
});
