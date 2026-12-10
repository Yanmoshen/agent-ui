import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tabs, TabsContent, TabsList, TabsPanels, TabsTrigger } from './tabs';

describe('Tabs', () => {
  it('arrow keys move between tabs and show their panels', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Project">
          <TabsTrigger value="a">Overview</TabsTrigger>
          <TabsTrigger value="b" count={3}>
            Components
          </TabsTrigger>
          <TabsTrigger value="c">Changelog</TabsTrigger>
        </TabsList>
        <TabsPanels>
          <TabsContent value="a">Panel A</TabsContent>
          <TabsContent value="b">Panel B</TabsContent>
          <TabsContent value="c">Panel C</TabsContent>
        </TabsPanels>
      </Tabs>,
    );
    const [a, b, c] = screen.getAllByRole('tab');
    await user.click(a!);
    await user.keyboard('{ArrowRight}');
    expect(b).toHaveFocus();
    expect(b).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel B');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(a).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(c).toHaveAttribute('aria-selected', 'true');
    // the container knows which way we went (by position), for the rubber band and the slide
    expect(document.querySelector('.aui-tabs')).toHaveAttribute('data-dir', 'forward');
    await user.keyboard('{ArrowLeft}');
    expect(b).toHaveAttribute('aria-selected', 'true');
    expect(document.querySelector('.aui-tabs')).toHaveAttribute('data-dir', 'backward');
  });
});
