'use client';

import type { ReactNode, SelectHTMLAttributes } from 'react';

/**
 * A select with our own border and chevron. The native control keeps its own text
 * rendering (appearance is left alone) and its arrow is clipped by the wrapper, so
 * the label never runs under the chevron and Arabic labels keep their spacing.
 */
export function Select({
  className,
  wrapClassName,
  children,
  ...rest
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & {
  className?: string;
  wrapClassName?: string;
  children: ReactNode;
}) {
  return (
    <span className={`sel-wrap${wrapClassName ? ` ${wrapClassName}` : ''}`}>
      <select {...rest} className={`sel${className ? ` ${className}` : ''}`}>
        {children}
      </select>
    </span>
  );
}
