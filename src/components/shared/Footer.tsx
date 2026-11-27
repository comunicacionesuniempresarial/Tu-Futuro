import Image from "next/image";
import Link from "next/link";

interface FooterProps {
  disclaimer?: string;
}

const footerLinkClass = "inline-flex min-h-11 items-center rounded px-1 text-slate-800 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900";

export function Footer({ disclaimer }: FooterProps) {
  return (
    <footer className="footer-brand relative overflow-hidden border-t border-[var(--color-neon-primary)]/40 py-10 text-center">
      <div aria-hidden="true" className="footer-glow" />
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center gap-5 px-4 sm:px-6">
        {disclaimer && <p className="max-w-2xl text-xs text-slate-600">{disclaimer}</p>}
        <Image
          src="/logo/logo-header.png"
          alt="Uniempresarial — Fundación Universitaria Empresarial"
          width={1190}
          height={304}
          sizes="(max-width: 640px) 100vw, 256px"
          className="h-auto w-64 max-w-full object-contain"
        />
        <nav aria-label="Enlaces del sitio" className="flex flex-wrap items-center justify-center gap-x-4 text-sm font-semibold sm:gap-x-6">
          <Link href="/" className={footerLinkClass}>Inicio</Link>
          <Link href="/privacidad" className={footerLinkClass}>Privacidad y datos</Link>
          <Link href="/terminos" className={footerLinkClass}>Términos de uso</Link>
          <Link href="/admin/login" prefetch={false} className={footerLinkClass}>Acceso de admisiones</Link>
          <Link href="/test" prefetch={false} className={footerLinkClass}>Test vocacional</Link>
          <a href="https://uniempresarial.edu.co/pregrados-presenciales/" target="_blank" rel="noreferrer" className={footerLinkClass}>Programas Uniempresarial</a>
        </nav>
        <p className="text-xs text-slate-500">&copy; 2026 TuFuturoDual · Una experiencia de Uniempresarial</p>
      </div>
    </footer>
  );
}
