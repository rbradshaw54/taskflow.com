import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      closeButton={false}
      duration={6000}
      toastOptions={{
        classNames: {
          toast:
            '!rounded-xl !border-transparent !bg-primary !text-primary-foreground !font-sans !text-[0.9375rem] !shadow-lg',
          title: '!font-semibold',
          description: '!text-primary-foreground/80 line-clamp-3',
          actionButton:
            '!h-9 !rounded-lg !bg-accent !px-3 !text-sm !font-semibold !text-accent-foreground',
          error: '!bg-late !text-late-foreground !border-late-foreground/30 [&_[data-description]]:!text-late-foreground',
        },
      }}
    />
  );
}
