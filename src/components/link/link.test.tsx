import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Link } from './link';

describe('Link', () => {
  it('renders an anchor with the link styles', () => {
    render(<Link href="#a">安装说明</Link>);
    const a = screen.getByRole('link', { name: '安装说明' });
    expect(a).toHaveClass('aui-link');
    expect(a).toHaveAttribute('data-variant', 'default');
  });

  it('external opens in a new tab safely and says so to screen readers', () => {
    render(
      <Link variant="external" href="https://example.com">
        GitHub
      </Link>,
    );
    const a = screen.getByRole('link', { name: /^GitHub\s*\(opens in a new tab\)$/ });
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', 'noopener noreferrer');
    expect(a.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('asChild styles the child element', () => {
    render(
      <Link asChild variant="arrow">
        <a href="/docs" data-router="">
          文档
        </a>
      </Link>,
    );
    const a = screen.getByRole('link', { name: '文档' });
    expect(a).toHaveAttribute('data-router');
    expect(a).toHaveClass('aui-link');
    expect(a.querySelector('svg')).not.toBeNull();
  });
});
