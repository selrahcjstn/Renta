import { render, screen } from '@testing-library/react';
import { PipAvatar, PipMascot, pipUrl, type PipPose } from './PipMascot';

const POSES: PipPose[] = ['default', 'discovering', 'searching', 'thinking', 'excited', 'success', 'waiting', 'error', 'empty', 'sleepy'];

describe('PipMascot', () => {
  it.each(POSES)('has a drawing for the %s pose', (pose) => {
    expect(pipUrl(`pip-${pose}`)).toBeTruthy();
  });

  it('is decoration (empty alt) unless it carries meaning', () => {
    const { container, rerender } = render(<PipMascot />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    rerender(<PipMascot label="Pip waving hello" />);
    expect(screen.getByRole('img', { name: 'Pip waving hello' })).toBeInTheDocument();
  });

  it('floats by default and can sit still', () => {
    const { container, rerender } = render(<PipMascot />);
    expect(container.querySelector('img')).toHaveClass('animate-float');
    rerender(<PipMascot float={false} />);
    expect(container.querySelector('img')).not.toHaveClass('animate-float');
  });

  it('draws the head-only avatar', () => {
    const { container } = render(<PipAvatar pose="excited" />);
    expect(container.querySelector('img')?.getAttribute('src')).toContain('pip-avatar-excited');
  });

  it('fails loudly for a missing drawing', () => {
    expect(() => pipUrl('pip-dancing')).toThrow('Missing Pip asset');
  });
});
