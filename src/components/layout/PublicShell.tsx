import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

// Shared frame for every public page: before this, search, the instructor
// profile, the AI advisor, login and register had no navbar or footer, so
// there was no way back to the home page or to log in.
export function PublicShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col bg-background">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}
