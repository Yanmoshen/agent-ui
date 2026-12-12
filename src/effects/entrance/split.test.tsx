import { describe, expect, it } from 'vitest';
import { graphemes, indexTokens, splitText, textOf, unitCount } from './split';

const groups = (text: string, by: 'char' | 'word' = 'char', seg = true) =>
  splitText(text, by, seg).map((t) =>
    t.type === 'group' ? t.units.join('|') : t.type === 'space' ? '␣' : '⏎',
  );

describe('graphemes', () => {
  it('keeps emoji sequences and combining marks whole', () => {
    expect(graphemes('中文👍🏽👨‍👩‍👧é')).toEqual(['中', '文', '👍🏽', '👨‍👩‍👧', 'é']);
  });
  it('falls back to code points without Intl.Segmenter', () => {
    expect(graphemes('中👍🏽', false)).toEqual(['中', '👍', '🏽']);
  });
});

describe('splitText (char)', () => {
  it('gives each Chinese character its own group, punctuation riding along', () => {
    expect(groups('你好，世界。')).toEqual(['你', '好|，', '世', '界|。']);
  });
  it('keeps opening punctuation with the character after it', () => {
    expect(groups('他说“好”')).toEqual(['他', '说', '“|好|”']);
  });
  it('keeps Latin words together and splits them into letters', () => {
    expect(groups('Hi there, 3.14!')).toEqual(['H|i', '␣', 't|h|e|r|e|,', '␣', '3|.|1|4|!']);
  });
  it('mixes scripts and emoji, keeps line breaks', () => {
    expect(groups('共3项 👍🏽\nOK')).toEqual(['共', '3', '项', '␣', '👍🏽', '⏎', 'O|K']);
  });
  it('indexes units in reading order', () => {
    const tokens = indexTokens(splitText('ab 中'));
    expect(unitCount(splitText('ab 中'))).toBe(3);
    expect(tokens.flatMap((t) => (t.type === 'group' ? t.units.map((u) => u.i) : []))).toEqual([
      0, 1, 2,
    ]);
  });
});

describe('splitText (word)', () => {
  it('makes each Latin word one unit with its punctuation', () => {
    expect(groups('Hello, big world!', 'word')).toEqual(['Hello,', '␣', 'big', '␣', 'world!']);
  });
  it('falls back to whitespace without Intl.Segmenter', () => {
    expect(groups('Hello big world', 'word', false)).toEqual(['Hello', '␣', 'big', '␣', 'world']);
  });
});

describe('textOf', () => {
  it('reads strings, numbers and nested elements', () => {
    expect(
      textOf([
        '共 ',
        3,
        <b key="b">
          项<i>!</i>
        </b>,
        null,
        false,
      ]),
    ).toBe('共 3项!');
  });
});
