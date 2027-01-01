import React from 'react';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
export default function PublicLayout({ children, }) {
    return (<div className="min-h-screen bg-canvas text-slate-100 flex flex-col font-sans">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>);
}
