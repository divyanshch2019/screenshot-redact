interface ContainerProps {
  children: React.ReactNode
  className?: string
}

export default function Container({ children, className = '' }: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 ${className}`}
      style={{ maxWidth: '1000px' }}
    >
      {children}
    </div>
  )
}
