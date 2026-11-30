import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CodeField } from './CodeField';

function Harness({ error }: { error?: string }) {
  const [code, setCode] = useState('');
  return <CodeField value={code} onChange={setCode} error={error} />;
}

const boxes = () => screen.getAllByTestId('code-box').map((box) => box.textContent);

describe('CodeField', () => {
  it('shows each typed digit in its own box, ignoring anything else', async () => {
    render(<Harness />);
    expect(boxes()).toEqual(['', '', '', '', '', '']);
    await userEvent.type(screen.getByLabelText('6-digit code'), '4a8-2');
    expect(boxes()).toEqual(['4', '8', '2', '', '', '']);
  });

  it('fills every box from a pasted code with spaces, and stops at six', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('6-digit code');
    await userEvent.click(input);
    await userEvent.paste('482 913 7');
    expect(input).toHaveValue('482913');
    expect(boxes()).toEqual(['4', '8', '2', '9', '1', '3']);
  });

  it('takes digits back off the end with backspace', async () => {
    render(<Harness />);
    const input = screen.getByLabelText('6-digit code');
    await userEvent.type(input, '4829{Backspace}{Backspace}');
    expect(boxes()).toEqual(['4', '8', '', '', '', '']);
  });

  it('is one field for phone autofill and screen readers, with the error attached', () => {
    render(<Harness error="That code is wrong." />);
    const input = screen.getByLabelText('6-digit code');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('That code is wrong.');
  });
});
