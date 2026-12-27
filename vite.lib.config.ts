import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { licenseBanner, versionDefine } from './scripts/packageVersion.ts'

const NPM_EXTERNALS = [/^react($|\/)/, /^react-dom($|\/)/, /^date-holidays($|\/)/, /^yaml($|\/)/, /^qrcode($|\/)/]

export default defineConfig(({ mode }) => {
  const isElementBundle = mode === 'element'

  return {
    plugins: [react()],
    publicDir: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('production'), ...versionDefine },
    build: {
      outDir: isElementBundle ? 'dist-lib/cdn' : 'dist-lib/npm',
      emptyOutDir: true,
      sourcemap: true,
      license: { fileName: 'THIRD-PARTY-LICENSES.md' },
      lib: isElementBundle
        ? { entry: 'src/lib/element-auto.ts', formats: ['es'], fileName: () => 'calendar-widget.js' }
        : {
            entry: { index: 'src/lib/index.ts', routes: 'src/lib/routes.ts', ical: 'src/lib/ical.ts' },
            formats: ['es'],
          },
      rollupOptions: {
        external: isElementBundle ? [] : NPM_EXTERNALS,
        output: { minify: isElementBundle, postBanner: ({ isEntry }) => (isEntry ? licenseBanner : '') },
      },
    },
  }
})
