import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
    plugins: [react()],
    build: {
        emptyOutDir: false, // Don't wipe dist (popup build does that)
        outDir: 'dist',
        minify: false,
        rollupOptions: {
            input: {
                content: resolve(__dirname, 'src/content/index.ts'),
            },
            output: {
                entryFileNames: 'assets/[name].js',
                format: 'iife', // Self-contained bundle
                name: 'ChessCoachContent', // Global variable name for IIFE
                extend: true,
                globals: {
                    chrome: 'chrome' // Avoid bundling chrome? not needed for TS usually
                }
            }
        }
    },
    define: {
        'process.env.NODE_ENV': '"production"' // React needs this
    }
})
