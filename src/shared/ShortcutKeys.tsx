export function ShortcutKeys({ shortcut }: { shortcut: string }) {
  const parts = shortcut
    .replace(/⌃/g, 'Ctrl+').replace(/⌥/g, 'Alt+').replace(/⇧/g, 'Shift+').replace(/⌘/g, 'Cmd+')
    .split('+').map((p) => p.trim()).filter(Boolean)
  return (
    <span className="inline-flex items-center gap-1">
      {parts.map((key, i) => (
        <kbd key={i} className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-sans font-medium bg-gray-100 dark:bg-slate-700 border border-gray-300 dark:border-slate-500 text-gray-700 dark:text-slate-200 shadow-[0_1px_0_0] shadow-gray-300 dark:shadow-slate-600">
          {key}
        </kbd>
      ))}
    </span>
  )
}
