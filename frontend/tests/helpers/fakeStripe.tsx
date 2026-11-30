// Stand-ins for the Stripe libraries: no script, iframe or network.
import { useEffect, type ReactNode } from 'react';

export const confirmPayment = jest.fn();

/** Set to make the card form report that it could not load. */
export const behaviour = { formFailsToLoad: false };

export const reactStripe = {
  Elements: ({ children, options }: { children: ReactNode; options: { clientSecret: string } }) => (
    <div data-testid="elements" data-secret={options.clientSecret}>
      {children}
    </div>
  ),
  PaymentElement: function FakePaymentElement(props: {
    onReady: () => void;
    onLoadError: () => void;
  }) {
    useEffect(() => {
      if (behaviour.formFailsToLoad) props.onLoadError();
      else props.onReady();
      // Report once, when the form appears.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return <div>Champs de carte</div>;
  },
  useStripe: () => ({ confirmPayment }),
  useElements: () => ({}),
};
