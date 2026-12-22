// Fora da Lovable (ex.: Cloudflare), o servidor usa os valores públicos embutidos no build.
export function applyPublicEnv() {
 process.env['SUPABASE_URL'] ||= import.meta.env['VITE_SUPABASE_URL'];
 process.env['SUPABASE_PUBLISHABLE_KEY'] ||= import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
}
