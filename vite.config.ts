import type { UserConfig, ConfigEnv } from 'vite';
import pkg from './package.json';
import dayjs from 'dayjs';
import { loadEnv } from 'vite';
import { resolve } from 'path';
import { generateModifyVars } from './build/generate/generateModifyVars';
import { createProxy } from './build/vite/proxy';
import { wrapperEnv } from './build/utils';
import { createVitePlugins } from './build/vite/plugin';
import { OUTPUT_DIR } from './build/constant';

function pathResolve(dir: string) {
  return resolve(process.cwd(), '.', dir);
}

const { dependencies, devDependencies, name, version } = pkg;
const __APP_INFO__ = {
  pkg: { dependencies, devDependencies, name, version },
  lastBuildTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
};

export default ({ command, mode }: ConfigEnv): UserConfig => {
  const root = process.cwd();

  const env = loadEnv(mode, root);

  // The boolean type read by loadEnv is a string. This function can be converted to boolean type
  const viteEnv = wrapperEnv(env);

  const { VITE_PORT, VITE_PUBLIC_PATH, VITE_PROXY, VITE_DROP_CONSOLE } = viteEnv;

  const isBuild = command === 'build';
  const isProduction = mode === 'production';

  return {
    base: VITE_PUBLIC_PATH,
    root,
    
    // ✅ 启用缓存目录
    cacheDir: 'node_modules/.vite',
    
    resolve: {
      alias: [
        {
          find: 'vue-i18n',
          replacement: 'vue-i18n/dist/vue-i18n.cjs.js',
        },
        // /@/xxxx => src/xxxx
        {
          find: /\/@\//,
          replacement: pathResolve('src') + '/',
        },
        // /#/xxxx => types/xxxx
        {
          find: /\/#\//,
          replacement: pathResolve('types') + '/',
        },
      ],
    },
    server: {
      https: false,
      // Listening on all local IPs
      host: true,
      port: VITE_PORT,
      // Load proxy configuration from .env
      proxy: {
        ...createProxy(VITE_PROXY),
        // 添加文件上传代理
        '/fileupload': {
          target: 'http://172.16.0.238:35003',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(/^\/fileupload/, '/fileupload'),
        },
        // 添加Ai服务代理
        '/AiApi': {
          target: 'http://172.16.1.228:10045',
          changeOrigin: true,
          ws: true,
          rewrite: (path) => path.replace(/^\/AiApi/, ''),
        },
      },
      open: true, //vite项目启动时自动打开浏览器
    },
    esbuild: {
      drop: VITE_DROP_CONSOLE ? ['console', 'debugger'] : [],
    },
    build: {
      target: 'es2015',
      cssTarget: 'chrome80',
      outDir: OUTPUT_DIR,
      
      // ✅ 【核心优化】使用 esbuild 压缩（比 terser 快 20-40 倍）
      // 如果需要更高的压缩率，可以改回 'terser'
      minify: 'esbuild',
      
      // ✅ 如果使用 terser，使用简化配置
      // minify: 'terser',
      // terserOptions: {
      //   compress: {
      //     drop_console: VITE_DROP_CONSOLE,
      //     drop_debugger: true,
      //   },
      // },
      
      // ✅ 【核心优化】生产环境关闭 sourcemap
      sourcemap: !isProduction,
      
      // Turning off reportCompressedSize display can slightly reduce packaging time
      reportCompressedSize: false,
      
      chunkSizeWarningLimit: 2000,
      
      rollupOptions: {
        input: {
          index: pathResolve('index.html'),
        },
        
        // ✅ 启用缓存
        cache: true,
        
        // 静态资源分类打包
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
          
          // ✅ 【核心优化】手动代码分割策略
          manualChunks: (id) => {
            // node_modules 依赖分包
            if (id.includes('node_modules')) {
              // 大型依赖单独打包
              if (id.includes('monaco-editor')) {
                return 'monaco-editor';
              }
              if (id.includes('echarts')) {
                return 'echarts';
              }
              if (id.includes('ant-design-vue')) {
                return 'ant-design-vue';
              }
              if (id.includes('@ant-design/icons-vue')) {
                return 'ant-design-icons';
              }
              if (id.includes('lodash-es')) {
                return 'lodash';
              }
              if (id.includes('dayjs')) {
                return 'dayjs';
              }
              if (id.includes('axios')) {
                return 'axios';
              }
              if (id.includes('@logicflow')) {
                return 'logicflow';
              }
              if (id.includes('tinymce')) {
                return 'tinymce';
              }
              if (id.includes('cropperjs')) {
                return 'cropper';
              }
              if (id.includes('codemirror')) {
                return 'codemirror';
              }
              // 其他 node_modules 依赖统一打包
              return 'vendor';
            }
          },
        },
      },
    },
    define: {
      // setting vue-i18-next
      // Suppress warning
      __INTLIFY_PROD_DEVTOOLS__: false,
      __APP_INFO__: JSON.stringify(__APP_INFO__),
    },
    css: {
      preprocessorOptions: {
        less: {
          modifyVars: generateModifyVars(),
          javascriptEnabled: true,
        },
      },
    },

    // The vite plugin used by the project. The quantity is large, so it is separately extracted and managed
    plugins: createVitePlugins(viteEnv, isBuild),

    optimizeDeps: {
      esbuildOptions: {
        target: 'es2020',
      },
      // @iconify/iconify: The dependency is dynamically and virtually loaded by @purge-icons/generated, so it needs to be specified explicitly
      include: [
        // ✅ 基础依赖
        '@vue/runtime-core',
        '@vue/shared',
        '@iconify/iconify',
        
        // ✅ UI 组件库
        'ant-design-vue/es/locale/zh_CN',
        'ant-design-vue/es/locale/zh_TW',
        'ant-design-vue/es/locale/en_US',
        
        // ✅ Monaco Editor
        'monaco-editor/esm/vs/language/json/json.worker',
        'monaco-editor/esm/vs/language/css/css.worker',
        'monaco-editor/esm/vs/language/html/html.worker',
        'monaco-editor/esm/vs/language/typescript/ts.worker',
        'monaco-editor/esm/vs/editor/editor.worker',
        
        // ✅ 常用工具库
        'lodash-es',
        'dayjs',
        'axios',
      ],
    },
  };
};

