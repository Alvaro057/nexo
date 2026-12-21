/* NEXO · configuración pública del cliente.
   Solo datos públicos: la URL del proyecto y la clave PUBLICABLE (anon) de Supabase, que está pensada para
   ir en el navegador; la seguridad la ponen las políticas RLS y las Edge Functions.
   Nunca pongas aquí la clave service_role ni ningún secreto.
   Si se deja vacío, el juego funciona en local (y en claude.ai usa los servicios de la plataforma). */
window.NEXO_CONFIG = {
  supabaseUrl: '',
  supabaseKey: '',
};
