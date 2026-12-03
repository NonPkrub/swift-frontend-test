import ThemeToggle from '#/components/theme-toggle'

// No sidebar: the app has one page, so the header holds only the theme toggle.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-12 shrink-0 items-center justify-end border-b border-border px-3">
        <ThemeToggle />
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4">{children}</div>
      <footer className="px-4 pb-4 text-center text-muted-foreground text-sm">
        <p>© 2026 Frontend Developer Challenge | Good luck!</p>
      </footer>
    </div>
  )
}
