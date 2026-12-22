import './globals.css';
import type { ReactNode } from 'react';
export const metadata = { title: 'Kawal Sekitar' };
export const viewport = { interactiveWidget: 'resizes-visual' as const };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="id"><body>{children}</body></html>; }
