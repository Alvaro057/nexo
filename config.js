/* NEXO · configuración pública del cliente.
   Solo datos públicos: la URL del proyecto y la clave PUBLICABLE (anon) de Supabase, que está pensada para
   ir en el navegador; la seguridad la ponen las políticas RLS y las Edge Functions.
   Nunca pongas aquí la clave service_role ni ningún secreto.
   Si se deja vacío, el juego funciona en local (y en claude.ai usa los servicios de la plataforma). */
window.NEXO_CONFIG = {
  supabaseUrl: 'https://uypqzzonoptuknmfizst.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5cHF6em9ub3B0dWtubWZpenN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NDM3MjcsImV4cCI6MjExMzQxOTcyN30.iKm80CWqTBsJiWl349_UlbMRopiwo3SOQusx2334YPQ',
};
