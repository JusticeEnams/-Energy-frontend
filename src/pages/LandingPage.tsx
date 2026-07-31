import { Link } from 'react-router-dom';

export function LandingPage() {
  return <main className="min-h-screen bg-slate-950 text-white grid place-items-center p-6"><section className="max-w-3xl text-center"><div className="text-6xl font-black">+Energy</div><h1 className="text-4xl md:text-6xl font-bold mt-8">Protect your space. Share your energy.</h1><p className="text-slate-300 text-lg mt-5">A private social network where only invited people board your journey.</p><div className="mt-8 flex justify-center gap-3"><Link className="btn btn-primary" to="/login">Enter the cabin</Link><Link className="btn border border-slate-600" to="/signup">Request membership</Link></div></section></main>;
}
