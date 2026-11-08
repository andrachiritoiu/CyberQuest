/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_OPENSEARCH_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
