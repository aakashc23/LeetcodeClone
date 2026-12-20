import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'frontend-build',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('commonjsHelpers') || id.includes('vite/preload-helper') || id.includes('vite/modulepreload-polyfill')) return 'vendor-react';
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return 'vendor-react';
          if (/node_modules\/(monaco-editor|@monaco-editor)\//.test(id)) return 'vendor-monaco';
          if (/node_modules\/(@codemirror|codemirror|@lezer|style-mod|w3c-keyname|crelt)\//.test(id)) return 'vendor-codemirror';
          if (/node_modules\/(three|ogl)\//.test(id)) return 'vendor-three';
          if (/node_modules\/socket\.io-client|node_modules\/engine\.io-client|node_modules\/socket\.io-parser|node_modules\/@socket\.io/.test(id)) return 'vendor-socket';
          if (/node_modules\/(@tiptap|prosemirror-[^/]+|lowlight|highlight\.js|linkifyjs|orderedmap|rope-sequence|w3c-keyname)\//.test(id)) return 'vendor-editor';
          if (/node_modules\/(react-syntax-highlighter|refractor|prismjs|highlight\.js)\//.test(id)) return 'vendor-syntax';
          if (/node_modules\/(react-markdown|remark-[^/]+|rehype-[^/]+|unified|mdast-[^/]+|hast-[^/]+|micromark[^/]*|unist-[^/]+|vfile[^/]*|property-information|space-separated-tokens|comma-separated-tokens|decode-named-character-reference|character-entities[^/]*|bail|trough|devlop|ccount|markdown-table|html-url-attributes|estree-util-[^/]+|is-plain-obj|trim-lines|zwitch|longest-streak|lowlight)\//.test(id)) return 'vendor-markdown';
          return undefined;
        },
      },
    },
  },
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: [
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@tiptap/extension-image',
      '@tiptap/extension-link',
      '@tiptap/extension-table',
      '@tiptap/extension-table-row',
      '@tiptap/extension-table-header',
      '@tiptap/extension-table-cell',
      '@tiptap/extension-code-block-lowlight',
      '@tiptap/extension-highlight',
      '@tiptap/extension-text-align',
      '@tiptap/extension-typography',
    ],
  },
  server: {
    fs: {
      strict: false
    }
  }
});
