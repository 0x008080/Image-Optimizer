import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative asset paths, so the build works under any URL prefix
  // (e.g. GitHub Pages serves it from /Image-Optimizer/).
  base: './',
  // The encoders run in a module worker (they use dynamic imports for their WASM).
  worker: { format: 'es' },
  // jSquash loads its .wasm files relative to its own modules; pre-bundling them
  // into Vite's dep cache would break those paths in dev.
  optimizeDeps: {
    exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/oxipng', '@jsquash/resize', '@jsquash/webp'],
  },
  // host: listen on all interfaces so dev-container port forwarding (IPv4) works.
  // usePolling: the repo sits on a Windows drive mounted into the container,
  // which doesn't deliver file-change events, so HMR needs polling.
  server: { host: true, watch: { usePolling: true, interval: 300 } },
})
