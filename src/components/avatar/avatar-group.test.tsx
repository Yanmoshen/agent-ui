import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getInitials } from './avatar';
import { AvatarGroup, sliceAvatarItems } from './avatar-group';

describe('Avatar & AvatarGroup logic', () => {
  it('derives crisp CJK and Latin initials', () => {
    expect(getInitials('林清和')).toBe('清和');
    expect(getInitials('陈默')).toBe('陈默');
    expect(getInitials('Alex Chen')).toBe('AC');
    expect(getInitials('alice')).toBe('AL');
    expect(getInitials('   ')).toBe('');
  });

  it('slices visible items, hidden items and +N overflow count accurately', () => {
    const list = ['林清和', '周以安', '沈知微', '陈默', '顾南枝', '陆星辰'];
    const s1 = sliceAvatarItems(list, 4);
    expect(s1.visible).toEqual(['林清和', '周以安', '沈知微', '陈默']);
    expect(s1.hidden).toEqual(['顾南枝', '陆星辰']);
    expect(s1.overflowCount).toBe(2);

    // Total override larger than passed list
    const s2 = sliceAvatarItems(list.slice(0, 3), 3, 12);
    expect(s2.visible).toHaveLength(3);
    expect(s2.hidden).toEqual([]);
    expect(s2.overflowCount).toBe(9);

    // No overflow when within max
    const s3 = sliceAvatarItems(list.slice(0, 3), 4);
    expect(s3.overflowCount).toBe(0);
    expect(s3.hidden).toEqual([]);
  });

  it('renders capped visible avatars plus gold +N counter button', () => {
    render(
      <AvatarGroup
        max={3}
        items={[
          { name: '林清和' },
          { name: '周以安' },
          { name: '沈知微' },
          { name: '陈默' },
          { name: '顾南枝' },
        ]}
      />,
    );
    expect(screen.getByRole('img', { name: '林清和' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: '陈默' })).toBeNull();
    expect(screen.getByRole('button', { name: '还有 2 位成员' })).toHaveTextContent('+2');
  });
});
