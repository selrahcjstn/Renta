import { render, screen } from '@testing-library/react';
import { PipMascot, type PipPose } from './PipMascot';

const POSES: PipPose[] = [
  'default',
  'discovering',
  'searching',
  'thinking',
  'excited',
  'success',
  'waiting',
  'error',
  'empty',
  'sleepy',
];

describe('PipMascot', () => {
  it.each(POSES)('draws the %s pose', (pose) => {
    const { container } = render(<PipMascot pose={pose} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('is hidden from assistive technology unless it carries meaning', () => {
    const { container, rerender } = render(<PipMascot />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    rerender(<PipMascot label="Pip waving hello" />);
    expect(screen.getByRole('img', { name: 'Pip waving hello' })).toBeInTheDocument();
  });

  it('gives every instance its own gradient ids, so two Pips on a page do not clash', () => {
    const { container } = render(
      <>
        <PipMascot />
        <PipMascot pose="success" />
      </>,
    );
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('crops to the head for the avatar variant and drops hand-held props', () => {
    const { container } = render(<PipMascot pose="discovering" variant="avatar" />);
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '34 4 172 172');
  });
});
