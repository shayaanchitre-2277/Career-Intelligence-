import React from 'react'
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/utils'

interface RevealProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode
  className?: string
  delay?: number
  duration?: number
  yOffset?: number
}

/**
 * Reveal: Smooth scroll-triggered fade-up animation.
 * Triggers when entering the viewport from both top and bottom.
 * Respects prefers-reduced-motion.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.55,
  yOffset = 24,
  ...props
}: RevealProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration,
        delay,
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}

interface StaggerGroupProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode
  className?: string
  staggerDelay?: number
  as?: 'div' | 'ul' | 'ol' | 'section'
}

/**
 * StaggerGroup: Parent container coordinating staggered child reveals.
 */
export function StaggerGroup({
  children,
  className,
  staggerDelay = 0.08,
  as = 'div',
  ...props
}: StaggerGroupProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    const Tag = as
    return <Tag className={className}>{children}</Tag>
  }

  const MotionComponent = as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : as === 'section' ? motion.section : motion.div

  return (
    <MotionComponent
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </MotionComponent>
  )
}

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode
  className?: string
  yOffset?: number
  as?: 'div' | 'li' | 'article'
}

/**
 * StaggerItem: Child item inside a StaggerGroup.
 */
export function StaggerItem({
  children,
  className,
  yOffset = 20,
  as = 'div',
  ...props
}: StaggerItemProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    const Tag = as
    return <Tag className={className}>{children}</Tag>
  }

  const MotionComponent = as === 'li' ? motion.li : as === 'article' ? motion.article : motion.div

  return (
    <MotionComponent
      variants={{
        hidden: { opacity: 0, y: yOffset },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.5,
            ease: [0.21, 0.47, 0.32, 0.98],
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </MotionComponent>
  )
}

interface PreviewRevealProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode
  className?: string
  delay?: number
}

/**
 * PreviewReveal: Smooth scale-in + slide-up for dashboard and product cards.
 */
export function PreviewReveal({
  children,
  className,
  delay = 0.1,
  ...props
}: PreviewRevealProps) {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn('will-change-transform', className)}
      {...props}
    >
      {children}
    </motion.div>
  )
}
