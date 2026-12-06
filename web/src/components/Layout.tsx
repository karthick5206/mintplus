import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { InstallAppBar } from './InstallApp';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <Footer />
      <InstallAppBar />
    </div>
  );
}
