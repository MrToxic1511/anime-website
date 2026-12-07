import { TextareaHTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; error?: string; }

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\\s+/g, '-');
    return (
      <div className='w-full'>
        {label && <label htmlFor={inputId} className='block text-sm font-medium text-gray-700 mb-1'>{label}</label>}
        <textarea ref={ref} id={inputId} className={twMerge('w-full px-4 py-2.5 border rounded-lg bg-white text-gray-900 placeholder-gray-400 resize-y min-h-[100px]', 'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent', 'disabled:bg-gray-50 disabled:cursor-not-allowed', error && 'border-red-500 focus:ring-red-500', 'border-gray-300', className)} {...props} />
        {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';