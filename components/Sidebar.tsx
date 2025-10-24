import React, { useState } from 'react';
import { NavItemKey } from '../types';
import { NAV_ITEMS } from '../constants';
import { Sparkles, Menu, X } from 'lucide-react';

interface HeaderProps {
  activeView: NavItemKey;
  onNavItemClick: (view: NavItemKey) => void;
}

const Header: React.FC<HeaderProps> = ({ activeView, onNavItemClick }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleNavClick = (view: NavItemKey) => {
        onNavItemClick(view);
        setIsMobileMenuOpen(false);
    };

    return (
        <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 sticky top-0 z-40">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-20">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <Sparkles className="w-8 h-8 text-primary-400" />
                        <h1 className="text-2xl font-bold text-slate-100">ContentOS</h1>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-2">
                        {NAV_ITEMS.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => handleNavClick(item.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-md transition-colors duration-200 ${
                                    activeView === item.id
                                        ? 'bg-primary-600 text-white font-semibold'
                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                }`}
                            >
                                {React.cloneElement(item.icon, { className: 'w-5 h-5' })}
                                {item.label}
                            </button>
                        ))}
                    </nav>

                    {/* Mobile Menu Button */}
                    <div className="md:hidden">
                        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-200 p-2 -mr-2">
                            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            {isMobileMenuOpen && (
                <div className="md:hidden bg-slate-900 border-t border-slate-800 animate-fade-in-down">
                    <nav className="flex flex-col p-4 space-y-2">
                        {NAV_ITEMS.map((item) => (
                             <button
                                key={item.id}
                                onClick={() => handleNavClick(item.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-lg transition-colors duration-200 ${
                                activeView === item.id
                                    ? 'bg-primary-600 text-white font-semibold'
                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                }`}
                            >
                                {React.cloneElement(item.icon, { className: 'w-6 h-6' })}
                                {item.label}
                            </button>
                        ))}
                    </nav>
                </div>
            )}
        </header>
    );
};

export default Header;