import Link from 'next/link';
import ThemeToggle from './theme';

const navLink = 'text-sm text-muted transition-colors hover:text-ink';

export default function Topbar() {
  return (
    <header className='border-b border-rule'>
      <nav className='mx-auto flex h-16 max-w-4xl items-center justify-between px-6'>
        <Link href='/' className='font-serif text-lg font-medium sm:text-xl'>
          Graduate Compass
        </Link>
        <div className='flex items-center gap-4 sm:gap-6'>
          <a
            href='https://github.com/ObserverZQ/graduate-compass'
            className={navLink}
          >
            Source
          </a>
          <a href='mailto:kerryartemis@gmail.com' className={navLink}>
            Contact
          </a>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
