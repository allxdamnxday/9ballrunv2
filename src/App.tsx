import PoolTable from './components/PoolTable';
import Sidebar from './components/Sidebar';
import { useAnimation } from './hooks/useAnimation';

export default function App() {
  useAnimation();

  return (
    <div className="h-full flex">
      <PoolTable />
      <Sidebar />
    </div>
  );
}
