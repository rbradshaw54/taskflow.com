import { toast } from 'sonner';

function copyOldWay(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export async function copyPath(text: string) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = copyOldWay(text);
  }
  if (ok) toast.success('Path copied');
  else
    toast.error('Could not copy the path', {
      description: 'Select the text and copy it by hand instead.',
    });
}
