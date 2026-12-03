import { Barlow_Condensed, Public_Sans } from 'next/font/google';
import { BRAND } from './components/brand';
import './globals.css';

const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-display',
});
const body = Public_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata = {
  title: `${BRAND.name}: attendance check`,
  description: 'Upload a timesheet, see what looks unusual, and decide on every flag yourself.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
