import type { SVGProps } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import type { Role } from '../auth/AuthContext'
import { IconLedger, IconProfile, IconUsers } from '../components/ui/icons'

interface Tab {
  to: string
  labelKey: string
  Icon: (props: SVGProps<SVGSVGElement>) => React.ReactElement
  roles?: Role[]
}

const TABS: Tab[] = [
  { to: '/dashboard', labelKey: 'nav.overview', Icon: IconLedger },
  { to: '/users', labelKey: 'nav.users', Icon: IconUsers, roles: ['ADMIN'] },
  { to: '/profile', labelKey: 'nav.profile', Icon: IconProfile },
]

export function BottomNav({ role }: { role: Role }) {
  const { t } = useTranslation()
  const tabs = TABS.filter((tab) => !tab.roles || tab.roles.includes(role))

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-safe">
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ to, labelKey, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex h-nav flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                  isActive ? 'text-primary' : 'text-fg-muted'
                }`
              }
            >
              <Icon className="size-6" />
              {t(labelKey)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
