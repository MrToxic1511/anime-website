import { HTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface CardProps extends HTMLAttributes<HTMLDivElement> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, ...props }, ref) => <div ref={ref} className={twMerge('bg-white border border-gray-200 rounded-xl shadow-sm', className)} {...props}>{children}</div>
);
Card.displayName = 'Card';