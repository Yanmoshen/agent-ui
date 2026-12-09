import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

describe('Card', () => {
  it('renders all parts with a level-3 heading by default', () => {
    render(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Recent tasks</CardTitle>
          <CardDescription>Last 24 hours</CardDescription>
        </CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Recent tasks' })).toBeInTheDocument();
    expect(screen.getByText('Last 24 hours')).toBeInTheDocument();
    expect(screen.getByText('Body')).toHaveAttribute('data-slot', 'card-content');
    expect(screen.getByText('Footer')).toHaveAttribute('data-slot', 'card-footer');
    expect(screen.getByTestId('card')).toHaveClass('rounded-card', 'shadow-elev-2');
  });

  it('CardTitle can change heading level', () => {
    render(<CardTitle as="h2">Title</CardTitle>);
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('elevation, interactive and className are applied', () => {
    render(<Card data-testid="c" elevation={3} interactive className="p-0" />);
    const card = screen.getByTestId('c');
    expect(card).toHaveClass('shadow-elev-3', 'hover:-translate-y-0.5', 'p-0');
    expect(card).not.toHaveClass('p-[18px]');
  });

  it('forwards refs on every part', () => {
    const refs = {
      card: React.createRef<HTMLDivElement>(),
      header: React.createRef<HTMLDivElement>(),
      title: React.createRef<HTMLHeadingElement>(),
      content: React.createRef<HTMLDivElement>(),
      footer: React.createRef<HTMLDivElement>(),
    };
    render(
      <Card ref={refs.card}>
        <CardHeader ref={refs.header}>
          <CardTitle ref={refs.title}>t</CardTitle>
        </CardHeader>
        <CardContent ref={refs.content} />
        <CardFooter ref={refs.footer} />
      </Card>,
    );
    for (const ref of Object.values(refs)) expect(ref.current).toBeInstanceOf(HTMLElement);
  });
});
