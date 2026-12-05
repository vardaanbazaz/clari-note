import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { App } from '../src/App';

afterEach(cleanup);

it('renders the app shell frame', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'ClariNote' })).toBeTruthy();
  expect(screen.getByLabelText('Sidebar')).toBeTruthy();
  expect(screen.getByRole('main')).toBeTruthy();
});
