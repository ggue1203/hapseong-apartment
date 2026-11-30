import { useLayout } from './hooks/useLayout';
import { TABS, go, useRoute } from './nav';
import { Practice } from './screens/Practice';
import { MockExam } from './screens/MockExam';
import { Apartment } from './screens/Apartment';

function Screen({ tab }: { tab: string }) {
  return <div className="page"><h1 className="page-title">{TABS.find(t => t.id === tab)?.label}</h1><p className="muted">준비 중</p></div>;
}

export default function App() {
  const layout = useLayout();
  const { tab, params } = useRoute();
  return (
    <div className={`app app-${layout}`}>
      <nav className="nav" aria-label="메뉴">
        {layout === 'tablet' && <div className="brand">합성학 아파트</div>}
        {TABS.map(t => (
          <button key={t.id} className={`nav-item${t.id === tab ? ' on' : ''}`} onClick={() => go(t.id)} aria-current={t.id === tab ? 'page' : undefined}>
            <span className="nav-icon" aria-hidden>{t.icon}</span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>
      <main className="main">
        {tab === 'practice' ? <Practice key={params.toString()} params={params} />
          : tab === 'exam' ? <MockExam />
          : tab === 'apartment' ? <Apartment />
          : <Screen tab={tab} />}
      </main>
    </div>
  );
}
