import { Link } from 'react-router-dom'
import { MODULE_ROUTES } from '@/config/navigationConfig'
import { useAuth } from '@/context/useAuth'

/** Landing page: links to everything that works today. */
export default function HomeDashboard() {
  const { user } = useAuth()

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome{user?.name ? `, ${user.name}` : ''}</h1>
          <p className="page-subtitle">Choose where you want to work</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {MODULE_ROUTES.map(({ label, icon: Icon, basePath, tabs }) => {
          const available = tabs?.filter((tab) => !tab.comingSoon) ?? []
          if (available.length === 0) return null
          return (
            <section key={basePath} className="section-card">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#043793]">
                <Icon width={18} height={18} />
                {label}
              </h2>
              <ul className="space-y-1">
                {available.map((tab) => (
                  <li key={tab.path}>
                    <Link
                      to={`${basePath}/${tab.path}`}
                      className="block rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-50 hover:text-[#043793]"
                    >
                      {tab.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
