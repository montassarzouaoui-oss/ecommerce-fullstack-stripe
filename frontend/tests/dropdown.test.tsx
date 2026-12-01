import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import Dropdown from '../src/components/Dropdown';

const OPTIONS = [
  { value: 'tn', label: 'Tunisie' },
  { value: 'dz', label: 'Algérie' },
  { value: 'fr', label: 'France' },
];

const changed = jest.fn();

function Example() {
  const [value, setValue] = useState('tn');
  return (
    <>
      <Dropdown
        aria-label="Pays"
        options={OPTIONS}
        value={value}
        onChange={(next) => {
          changed(next);
          setValue(next);
        }}
      />
      <button type="button">Ailleurs</button>
    </>
  );
}

const list = () => screen.getByRole('combobox', { name: 'Pays' });
const option = (name: string) => screen.getByRole('option', { name });

beforeEach(() => {
  changed.mockReset();
  render(<Example />);
});

it('opens on click, marks the current value and chooses another', async () => {
  expect(list()).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(list());
  expect(option('Tunisie')).toHaveAttribute('aria-selected', 'true');

  await userEvent.click(option('France'));

  expect(changed).toHaveBeenCalledWith('fr');
  expect(list()).toHaveTextContent('France');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('works with the keyboard alone', async () => {
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('listbox')).toBeInTheDocument();

  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}');
  expect(list()).toHaveAttribute('aria-activedescendant', option('Algérie').id);
  await userEvent.keyboard('{Enter}');
  expect(changed).toHaveBeenLastCalledWith('dz');

  await userEvent.keyboard(' {End} ');
  expect(changed).toHaveBeenLastCalledWith('fr');
  await userEvent.keyboard('{Enter}{Home}{Enter}');
  expect(changed).toHaveBeenLastCalledWith('tn');
});

it('jumps to an option by its first letter, accents ignored', async () => {
  await userEvent.tab();
  await userEvent.keyboard('a{Enter}');

  expect(changed).toHaveBeenCalledWith('dz');
});

it('closes without changing on Escape, on a second click and when left', async () => {
  await userEvent.click(list());
  await userEvent.keyboard('{ArrowDown}{Escape}');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

  await userEvent.click(list());
  await userEvent.click(list());
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

  await userEvent.click(list());
  await userEvent.click(screen.getByRole('button', { name: 'Ailleurs' }));
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(changed).not.toHaveBeenCalled();
});
