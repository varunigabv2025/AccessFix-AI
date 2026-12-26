import './style.css';
export const metadata = {
  title: 'AccessFix AI — Accessibility for Next.js',
  description: 'Review and verify accessible button names in Next.js projects.'
};
export default function Layout({
  children
}: {
  children: React.ReactNode;
}) {
  return <html lang="en"><body>{children}</body></html>;
}
