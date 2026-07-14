import { NavLink } from 'react-router-dom'

interface Tab {
  to: string;
  label: string;
  icon: (active: boolean) => React.ReactNode;
}

const tabs: Tab[] = [
  {
    to: '/',
    label: 'Check',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth={active ? 2.5 : 1.8}
        stroke="currentColor"
        className="w-6 h-6"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m16.5 16.5 3.5 3.5" strokeLinecap="round" />
        {active && <path d="M8.5 11a2.5 2.5 0 0 1 2.5-2.5" strokeLinecap="round" />}
      </svg>
    ),
  },
  {
    to: '/prospects',
    label: 'My Prospects',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth={active ? 2.5 : 1.8}
        stroke="currentColor"
        className="w-6 h-6"
      >
        <circle cx="9" cy="7" r="3" />
        <path d="M3 20c0-3.314 2.686-6 6-6s6 2.686 6 6" strokeLinecap="round" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
        <path d="M21 20c0-2.761-1.79-5.111-4.25-5.83" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    to: '/rankings',
    label: 'Rankings',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill={active ? 'currentColor' : 'none'}
        strokeWidth={active ? 0 : 1.8}
        stroke="currentColor"
        className="w-6 h-6"
      >
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'My Profile',
    icon: (active) => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth={active ? 2.5 : 1.8}
        stroke="currentColor"
        className="w-6 h-6"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
      </svg>
    ),
  },
]

export default function BottomNav() {
  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* decorative top border */}
      <div className="h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

      <div className="bg-primary/95 backdrop-blur-md flex items-stretch">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              [
                'flex-1 flex flex-col items-center justify-center gap-1 py-3 transition-all duration-200 relative select-none',
                isActive
                  ? 'text-accent'
                  : 'text-surface/50 active:text-surface/80',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {/* active indicator pill */}
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-accent rounded-b-full" />
                )}
                <span className={isActive ? 'scale-110 transition-transform duration-200' : 'transition-transform duration-200'}>
                  {tab.icon(isActive)}
                </span>
                <span
                  className={[
                    'text-[10px] font-medium tracking-wide leading-none',
                    isActive ? 'opacity-100' : 'opacity-60',
                  ].join(' ')}
                >
                  {tab.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
