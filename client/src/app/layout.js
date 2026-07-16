import './globals.css';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { SocketProvider } from '@/context/SocketContext';
import { NotificationsProvider } from '@/context/NotificationsContext';
import InviteListener from '@/components/InviteListener';

export const metadata = {
  title: 'StarTalk — Live Pitch. Real Connections.',
  description: 'Connect with investors through 120-second live video pitches.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <SocketProvider>
              <NotificationsProvider>
                <InviteListener />
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '14px',
                  borderRadius: '8px',
                },
                success: {
                  iconTheme: { primary: 'var(--primary)', secondary: '#fff' },
                },
              }}
            />
              </NotificationsProvider>
            </SocketProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
