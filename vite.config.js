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
        orderNofesh: resolve(__dirname, "order/nofesh-baharim/index.html"),
        reportTzlilim: resolve(__dirname, "report/villa-tzlilim/index.html"),
        approveTzlilim: resolve(__dirname, "approve/villa-tzlilim/index.html"),
        approveTzlilimReels: resolve(__dirname, "approve/villa-tzlilim/reels/index.html"),
        sell: resolve(__dirname, "sell/index.html"),
        sellOnline: resolve(__dirname, "sell/online/index.html"),
      },
    },
  },
});
