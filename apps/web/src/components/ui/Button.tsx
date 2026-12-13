import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';

type Variant = 'primary' | 'secondary' | 'gold' | 'success' | 'outline' | 'ghost' | 'onDark';
type Size = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 min-h-11';
const sizes: Record<Size, string> = { md: 'px-5 py-2.5 text-sm', lg: 'px-7 py-3.5 text-base' };
const variants: Record<Variant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-700',
  secondary: 'bg-sky text-navy-900 hover:bg-sky/85',
  gold: 'bg-gold text-navy-900 hover:bg-gold/90',
  success: 'bg-emerald-700 text-white hover:bg-emerald-700/90',
  outline: 'border-2 border-navy text-navy hover:bg-navy hover:text-white',
  ghost: 'text-navy hover:bg-navy-50',
  onDark: 'border-2 border-white/70 text-white hover:bg-white hover:text-navy',
};

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md') =>
  `${base} ${sizes[size]} ${variants[variant]}`;

interface CommonProps {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
}

export function Button({
  variant,
  size,
  className = '',
  ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className = '',
  ...props
}: CommonProps & LinkProps) {
  return <Link className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}
