import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConvexAuthProvider } from '@convex-dev/auth/react'
import { ConvexReactClient } from 'convex/react'
import posthog from 'posthog-js'
import './index.css'
import App from './App.tsx'

const phKey = import.meta.env.VITE_PUBLIC_POSTHOG_KEY as string | undefined
if (phKey) {
  posthog.init(phKey, {
    api_host: (import.meta.env.VITE_PUBLIC_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com',
    capture_pageview: false, // manual tracking via useEffect on route changes
  })
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      <App />
    </ConvexAuthProvider>
  </StrictMode>,
)
