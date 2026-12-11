// The config itself lives in @tourpass/config/vite/dashboards, shared with nothing else today
// but kept beside the other build configs. This file is here so that `vite` finds it by name,
// the way apps/website keeps a next.config.ts: every caller — a developer, a script, the
// Dockerfile — then runs plain `vite build --mode <portal>` with no --config flag to forget.
export { default } from '@tourpass/config/vite/dashboards';
