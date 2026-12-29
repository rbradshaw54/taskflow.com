import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-serif text-xl', className)}>
      <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={32} height={32} className="size-8" />
      TaskFlow
    </span>
  );
}
