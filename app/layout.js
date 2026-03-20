import './globals.css'

export const metadata = {
  title: 'IDSS — PESTEL Intelligence',
  description: 'Intelligent Decision Support System for Thai News Classification',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
