import { describe, expect, it } from 'vitest';
import { categoryChainIsActive } from '@/modules/catalog/service';
import { CATEGORY_SLUG_RE, wouldCreateCycle } from './service';

const tree = [
  { id: 'root', parentId: null },
  { id: 'child-a', parentId: 'root' },
  { id: 'child-b', parentId: 'root' },
  { id: 'grandchild', parentId: 'child-a' },
];

describe('wouldCreateCycle', () => {
  it('rejects self-parenting', () => {
    expect(wouldCreateCycle(tree, 'root', 'root')).toBe(true);
  });

  it('rejects parenting to a descendant', () => {
    expect(wouldCreateCycle(tree, 'root', 'grandchild')).toBe(true);
    expect(wouldCreateCycle(tree, 'child-a', 'grandchild')).toBe(true);
  });

  it('allows root parent and sideways moves', () => {
    expect(wouldCreateCycle(tree, 'child-a', null)).toBe(false);
    expect(wouldCreateCycle(tree, 'child-a', 'child-b')).toBe(false);
    expect(wouldCreateCycle(tree, 'grandchild', 'child-b')).toBe(false);
    expect(wouldCreateCycle(tree, 'child-b', 'child-a')).toBe(false);
  });

  it('fails closed on a pre-corrupted cycle', () => {
    const corrupt = [
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' },
      { id: 'c', parentId: null },
    ];
    expect(wouldCreateCycle(corrupt, 'c', 'a')).toBe(true);
  });
});

describe('CATEGORY_SLUG_RE', () => {
  it('accepts url-safe slugs', () => {
    expect(CATEGORY_SLUG_RE.test('scarf-shawl')).toBe(true);
    expect(CATEGORY_SLUG_RE.test('raw-scarf-fabric-2')).toBe(true);
    expect(CATEGORY_SLUG_RE.test('a')).toBe(true);
  });

  it('rejects Persian, spaces, uppercase and punctuation', () => {
    expect(CATEGORY_SLUG_RE.test('روسری')).toBe(false);
    expect(CATEGORY_SLUG_RE.test('Scarf Shawl')).toBe(false);
    expect(CATEGORY_SLUG_RE.test('-leading')).toBe(false);
    expect(CATEGORY_SLUG_RE.test('trailing-')).toBe(false);
    expect(CATEGORY_SLUG_RE.test('double--hyphen')).toBe(false);
    expect(CATEGORY_SLUG_RE.test('under_score')).toBe(false);
  });
});

describe('categoryChainIsActive', () => {
  const cats = [
    { id: 'root', parentId: null, isActive: true },
    { id: 'child', parentId: 'root', isActive: true },
    { id: 'off-root', parentId: null, isActive: false },
    { id: 'under-off', parentId: 'off-root', isActive: true },
  ];

  it('is true for a fully active chain', () => {
    expect(categoryChainIsActive(cats, cats[1])).toBe(true);
  });

  it('is false when the category itself is inactive', () => {
    expect(categoryChainIsActive(cats, cats[2])).toBe(false);
  });

  it('is false when an ancestor is inactive (subtree hidden)', () => {
    expect(categoryChainIsActive(cats, cats[3])).toBe(false);
  });
});
