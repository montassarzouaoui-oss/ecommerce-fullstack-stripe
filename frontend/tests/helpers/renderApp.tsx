import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import App from '../../src/App';
import AuthProvider from '../../src/context/AuthProvider';
import CartProvider from '../../src/context/CartProvider';

/** Shows the current URL, so tests can check navigation. */
function LocationProbe() {
  const { pathname, search } = useLocation();
  // Not <output>: that element has the "status" role, which tests use for loading states.
  return <span data-testid="location">{pathname + search}</span>;
}

/** The whole application at a given address, with the real cart provider. */
export const renderApp = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <CartProvider>
        <AuthProvider>
          <App />
          <LocationProbe />
        </AuthProvider>
      </CartProvider>
    </MemoryRouter>,
  );
