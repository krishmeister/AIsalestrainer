'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, UploadCloud, Swords, Sun, Menu, X } from 'lucide-react';

export default function ClientLayout({ children }) {
    const pathname = usePathname();
    const [user, setUser] = React.useState('Kunal');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const isLoginPage = pathname === '/login';

    React.useEffect(() => {
        const stored = localStorage.getItem('solar_username');
        if (stored) setUser(stored);
    }, []);

    // Close mobile menu on route change
    React.useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname]);

    if (isLoginPage) {
        return <>{children}</>;
    }

    return (
        <div className="flex min-h-screen">
            {/* MOBILE MENU BUTTON */}
            <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden fixed top-4 left-4 z-[60] p-2 bg-slate-900 text-white rounded-lg shadow-lg"
                aria-label="Toggle Menu"
            >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* SIDEBAR - Desktop: Fixed, Mobile: Slide-in Drawer */}
            <aside className={`
                w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 left-0 z-50
                transform transition-transform duration-300 ease-in-out
                ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0
            `}>
                {/* Logo Area */}
                <div className="h-20 flex items-center px-6 border-b border-slate-800">
                    <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                        <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
                            <Sun className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-lg tracking-tight">SolarFlow</span>
                    </Link>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-4 py-8 space-y-2">
                    <NavLink href="/" icon={<LayoutDashboard size={20} />} label="Command Center" active={pathname === '/'} />
                    <NavLink href="/upload" icon={<UploadCloud size={20} />} label="Upload Portal" active={pathname === '/upload'} />
                    <NavLink href="/dojo" icon={<Swords size={20} />} label="The Dojo" active={pathname.startsWith('/dojo')} />
                </nav>

                {/* Footer / User */}
                <div className="p-4 border-t border-slate-800">
                    <div className="flex items-center gap-3 px-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-bold ring-1 ring-indigo-500/50 text-indigo-200">
                            {user.charAt(0).toUpperCase()}
                        </div>
                        <div className="text-xs">
                            <p className="font-bold text-slate-200">{user}</p>
                            <p className="text-slate-500">Sales Director</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* MOBILE OVERLAY */}
            {mobileMenuOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* MAIN CONTENT AREA - Responsive margin */}
            <div className="flex-1 lg:ml-64 min-w-0">
                {children}
            </div>
        </div>
    );
}

function NavLink({ href, icon, label, active }) {
    return (
        <Link
            href={href}
            className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all group ${active
                ? 'text-white border border-white/10 bg-white/5 shadow-[0_0_15px_-3px_rgba(255,255,255,0.2)]'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
        >
            <span className={active ? 'text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]' : 'group-hover:text-indigo-400 transition-colors'}>{icon}</span>
            {label}
        </Link>
    )
}
