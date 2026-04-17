import React, { useState } from 'react';

const Checkout = ({ plan, onBack }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/functions/create-stripe-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('sb-access-token')}`,
        },
        body: JSON.stringify({ plan }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to initialize checkout');
      }

      const { sessionId } = await response.json();

      // Redirect to Stripe Checkout
      const stripe = window.Stripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);
      const { error: stripeError } = await stripe.redirectToCheckout({
        sessionId,
      });

      if (stripeError) {
        throw stripeError;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const planDetails = {
    free: { price: '$0', interval: '/month', label: 'Free Plan' },
    pro: { price: '$29', interval: '/month', label: 'Pro Plan' },
    enterprise: { price: 'Custom', interval: '/month', label: 'Enterprise Plan' },
  };

  return (
    <div className="checkout-overlay">
      <div className="checkout-modal">
        <button onClick={onBack} className="checkout-back">
          ← Back
        </button>
        <h2>Subscribe to {planDetails[plan].label}</h2>
        <p className="checkout-price">
          <strong>{planDetails[plan].price}</strong>
          <span>{planDetails[plan].interval}</span>
        </p>

        {plan === 'pro' && (
          <ul className="checkout-features">
            <li>✓ Unlimited Projects</li>
            <li>✓ 10K Requests/month</li>
            <li>✓ Priority Support</li>
          </ul>
        )}

        {plan === 'enterprise' && (
          <ul className="checkout-features">
            <li>✓ All Pro features</li>
            <li>✓ SLA Guarantee</li>
            <li>✓ Dedicated Account Manager</li>
            <li>✓ Custom Integrations</li>
          </ul>
        )}

        <button
          className="btn btn-accent checkout-button"
          onClick={handleCheckout}
          disabled={loading}
        >
          {loading ? 'Processing...' : plan === 'enterprise' ? 'Contact Sales' : `Start ${planDetails[plan].label}`}
        </button>

        {error && <div className="error">{error}</div>}

        <div className="checkout-footer">
          <small>
            Secure checkout powered by{' '}
            <img
              src="https://js.stripe.com/v3/fingerprinted/img/checkout/accepted-payment-methods.png"
              alt="Stripe"
              style={{ height: '16px', verticalAlign: 'middle' }}
            />
          </small>
        </div>
      </div>
    </div>
  );
};

export default Checkout;