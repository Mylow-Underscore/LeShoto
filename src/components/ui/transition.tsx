'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import React from 'react'
import CustomLink from './Link'
import { cn } from './Typography'

interface CustomTransitionProps {
  href?: string
  targetId?: string
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'primary' | 'outline' | 'ghost' | 'accent' | 'blue'
  onNavigate?: () => void
}

export default function CustomTransition({
  href,
  targetId,
  children,
  className,
  variant = 'default',
  onNavigate,
}: CustomTransitionProps) {
  const router = useRouter()

  if (targetId) {
    const handleClick = (event: React.MouseEvent) => {
      event.preventDefault()
      const element = document.getElementById(targetId)

      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else if (href) {
        router.push(href)
      }

      onNavigate?.()
    }

    const variantStyles = {
      default: 'text-secondary-500 hover:text-accent-500 transition-colors',
      primary: 'bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-accent transition-colors',
      outline: 'border border-primary-400 px-4 py-2 rounded-lg hover:bg-primary-500 hover:border-primary-500 transition-colors',
      ghost: 'text-secondary-400 hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-1 rounded-md transition-colors',
      accent: 'text-accent-500 font-bold hover:underline transition-colors',
      blue: 'text-teal-300 hover:text-accent-500 transition-colors',
    }

    return (
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleClick}
        className={cn(variantStyles[variant], className)}
      >
        {children}
      </motion.button>
    )
  }

  if (href) {
    return (
      <CustomLink href={href} variant={variant} className={className} onNavigate={onNavigate}>
        {children}
      </CustomLink>
    )
  }

  return <>{children}</>
}
