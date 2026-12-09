import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { Textarea } from './textarea';

describe('Textarea', () => {
  it('renders a multi-line textbox that accepts Enter', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Prompt" />);
    const box = screen.getByRole('textbox', { name: 'Prompt' });
    expect(box.tagName).toBe('TEXTAREA');
    await user.type(box, 'line 1{Enter}line 2');
    expect(box).toHaveValue('line 1\nline 2');
  });

  it('forwards ref and lets className override defaults', () => {
    const ref = React.createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="p" className="resize-y" />);
    expect(ref.current).toHaveClass('resize-y');
    expect(ref.current).not.toHaveClass('resize-none');
  });

  it('supports disabled and invalid', () => {
    render(<Textarea aria-label="p" disabled aria-invalid />);
    const box = screen.getByRole('textbox');
    expect(box).toBeDisabled();
    expect(box).toBeInvalid();
  });
});
