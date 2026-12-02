import { createBrowserClient } from '@supabase/ssr'

function fabriquer() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}

// Une seule instance par onglet : plusieurs clients se disputent le verrou d'authentification
// (« Lock ... was released because another request stole it »).
let instance: ReturnType<typeof fabriquer> | undefined

export function createClient() {
  if (!instance) instance = fabriquer()
  return instance
}
