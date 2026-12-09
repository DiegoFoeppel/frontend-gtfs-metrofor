/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** "api" (padrão) ou "static" */
  readonly VITE_DATA_SOURCE?: "api" | "static";
}
