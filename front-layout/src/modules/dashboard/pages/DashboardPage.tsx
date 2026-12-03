import { useAuth } from '../../../context/AuthContext';
import { Page, PageHeader } from '../../../components/layout/Page';
import { Card, CardHeader } from '../../../components/ui/Card';

function countBits(n: number): number {
  let count = 0;
  let v = n;
  while (v > 0) { count += v & 1; v >>= 1; }
  return count;
}

export function DashboardPage() {
  const { user } = useAuth();

  const activeModules = user?.role.modules.filter((m) => m.isActive && m.actions > 0) ?? [];
  const totalPermissions = activeModules.reduce((sum, m) => sum + countBits(m.actions), 0);

  const stats = [
    {
      label: 'Módulos activos',
      value: activeModules.length,
      description: 'Secciones a las que tienes acceso',
    },
    {
      label: 'Rol asignado',
      value: user?.role.name ?? '—',
      description: 'Perfil de permisos de tu cuenta',
    },
    {
      label: 'Permisos totales',
      value: totalPermissions,
      description: 'Acciones disponibles en todos los módulos',
    },
  ];

  return (
    <Page>
      <PageHeader
        title="Dashboard"
        description={<>Bienvenido, <span className="font-medium text-text">{user?.name}</span>. Aquí tienes un resumen de tu acceso.</>}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            as="div"
            className="p-5 flex flex-col gap-1"
          >
            <span className="text-xs font-medium text-secondary uppercase tracking-wide">{stat.label}</span>
            <span className="text-3xl font-black text-text">{stat.value}</span>
            <span className="text-xs text-secondary">{stat.description}</span>
          </Card>
        ))}
      </div>

      {/* Módulos con acceso */}
      {activeModules.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader title="Módulos disponibles" />
          <ul className="divide-y divide-border">
            {activeModules.map((mod) => (
              <li key={mod.route} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm text-text">{mod.name}</span>
                <span className="text-xs text-secondary bg-bg px-2 py-0.5 rounded-full border border-border">
                  {countBits(mod.actions)} acción{countBits(mod.actions) !== 1 ? 'es' : ''}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
}
