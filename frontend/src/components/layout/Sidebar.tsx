'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  BarChart3,
  Camera,
  Home,
  Scan,
  Sparkles
} from 'lucide-react'

const navigation = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: Home,
  },
  {
    name: 'Upload',
    href: '/dashboard/upload',
    icon: Camera,
  },
  {
    name: 'Detections',
    href: '/dashboard/detections',
    icon: Scan,
  },
  {
    name: 'Analytics',
    href: '/dashboard/analytics',
    icon: BarChart3,
  },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col bg-background border-r">
      {/* Navigation Menu */}
      <div className="flex-1 px-3 py-6 space-y-1">
        <div className="px-3 mb-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Navigation
          </h3>
        </div>
        
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200',
                'hover:bg-accent hover:text-accent-foreground hover:translate-x-1',
                'active:scale-[0.98]',
                isActive
                  ? 'bg-gradient-to-r from-primary/10 to-primary/5 text-primary border-l-4 border-primary'
                  : 'text-muted-foreground'
              )}
            >
              <div className={cn(
                "mr-3 p-1.5 rounded-md transition-colors",
                isActive 
                  ? "bg-primary/10 text-primary" 
                  : "bg-muted text-muted-foreground"
              )}>
                <item.icon className="h-4 w-4" />
              </div>
              <span className="font-medium">{item.name}</span>
              {isActive && (
                <div className="ml-auto w-2 h-2 rounded-full bg-primary animate-pulse"></div>
              )}
            </Link>
          )
        })}
      </div>

      {/* Footer/Bottom Section */}
      <div className="p-4 border-t">
        <div className="px-3 py-2 bg-gradient-to-r from-muted/50 to-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground text-center">
            v1.0.0 • Retail Vision AI
          </p>
        </div>
      </div>
    </div>
  )
}