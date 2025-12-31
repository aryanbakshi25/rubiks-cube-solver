import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rubik\'s Cube Solver - IDA* Algorithm',
  description: 'Interactive 3D Rubik\'s Cube with optimal IDA* solver',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
