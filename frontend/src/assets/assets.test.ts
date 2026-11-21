// Vite reads every SVG in this folder as text at build time, so the test needs no Node file APIs.
const modules = import.meta.glob<string>('./**/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const files = Object.entries(modules).map(([path, text]) => ({
  name: path.replace('./', ''),
  text,
}));

describe('SVG assets', () => {
  it('keeps every drawing in a named folder', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const { name } of files) {
      expect(name).toMatch(/^(brand|illustrations|landing|map|pip)\/[a-z0-9-]+\.svg$/);
    }
  });

  it('has the full Pip set from design.md 8.5', () => {
    const pip = files.filter((f) => f.name.startsWith('pip/')).map((f) => f.name);
    for (const pose of ['default', 'discovering', 'thinking', 'success', 'waiting', 'error', 'empty']) {
      expect(pip).toContain(`pip/pip-${pose}.svg`);
    }
    expect(pip).toContain('pip/pip-avatar-default.svg');
  });

  describe.each(files)('$name', ({ text }) => {
    it('is a scalable SVG', () => {
      expect(text.trimStart().startsWith('<svg')).toBe(true);
      expect(text).toMatch(/viewBox="[\d.\s-]+"/);
    });

    it('has no script, event handler, embedded HTML or external reference', () => {
      expect(text).not.toMatch(/<script/i);
      expect(text).not.toMatch(/\son[a-z]+=/i);
      expect(text).not.toMatch(/<foreignObject/i);
      expect(text).not.toMatch(/(?:href|src)="(?!#)/i);
      expect(text).not.toMatch(/url\((?!#)/i);
    });

    it('uses each id once', () => {
      const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('points every url(#id) at an id it defines', () => {
      const ids = new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      for (const [, ref] of text.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref);
    });
  });
});
