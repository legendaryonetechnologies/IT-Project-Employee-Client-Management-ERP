import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  lightText?: boolean;
}

export function BrandLogo({
  className,
  size = 'md',
  showText = false,
  subtitle,
  lightText = false,
}: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocalPath);

  const imgClasses = {
    sm: 'h-7 w-auto max-w-[36px]',
    md: 'h-9 w-auto max-w-[44px]',
    lg: 'h-12 w-auto max-w-[64px]',
  }[size];

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src={src}
        alt="Legendary One Logo"
        onError={() => {
          if (src !== BRAND.logoFallbackUrl) {
            setSrc(BRAND.logoFallbackUrl);
          }
        }}
        className={cn(imgClasses, 'object-contain shrink-0')}
      />
      {showText && (
        <div className="flex flex-col leading-tight min-w-0">
          <span
            className={cn(
              'font-heading font-semibold tracking-tight truncate',
              size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-[15px]',
              lightText ? 'text-white' : 'text-foreground'
            )}
          >
            {BRAND.shortName}
          </span>
          {subtitle && (
            <span
              className={cn(
                'text-[10.5px] truncate',
                lightText ? 'text-sidebar-muted' : 'text-muted-foreground'
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface DeveloperCreditProps {
  className?: string;
  light?: boolean;
}

export function DeveloperCredit({ className, light = false }: DeveloperCreditProps) {
  return (
    <span className={cn('text-[11px]', light ? 'text-sidebar-muted' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-medium underline-offset-2 hover:underline transition-colors',
          light ? 'text-indigo-200 hover:text-white' : 'text-primary hover:opacity-80'
        )}
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
