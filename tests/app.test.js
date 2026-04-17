import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Checkout from '../src/components/Checkout.jsx';
import React from 'react';

// Mock global Stripe
window.Stripe = vi.fn(() => ({
  redirectToCheckout: vi.fn(),
}));

// Mock Supabase client
global.fetch = vi.fn();

describe('Checkout Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('sb-access-token', 'mock-token');
  });

  it('renders Pro plan with correct details', () => {
    render(<Checkout plan="pro" onBack={() => {}} />);
    
    expect(screen.getByText('Subscribe to Pro Plan')).toBeInTheDocument();
    expect(screen.getByText('$29')).toBeInTheDocument();
    expect(screen.getByText('/month')).toBeInTheDocument();
    expect(screen.getAllByText('✓').length).toBe(3);
  });

  it('handles checkout initiation for Pro plan', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ sessionId: 'test_session_123' }),
    });

    render(<Checkout plan="pro" onBack={() => {}} />);
    
    const button = screen.getByText('Start Pro Plan');
    await fireEvent.click(button);

    expect(global.fetch).toHaveBeenCalledWith(
      '/functions/create-stripe-checkout-session',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock-token',
        },
        body: JSON.stringify({ plan: 'pro' }),
      })
    );
  });

  it('shows error when checkout fails', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ message: 'Payment failed' }),
    });

    render(<Checkout plan="pro" onBack={() => {}} />);
    
    const button = screen.getByText('Start Pro Plan');
    await fireEvent.click(button);

    expect(await screen.findByText('Payment failed')).toBeInTheDocument();
  });

  it('disables button during loading state', async () => {
    global.fetch.mockImplementation(() => new Promise(() => {}));
    
    render(<Checkout plan="pro" onBack={() => {}} />);
    
    const button = screen.getByText('Start Pro Plan');
    await fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Processing...');
  });

  it('renders Enterprise plan with contact sales CTA', () => {
    render(<Checkout plan="enterprise" onBack={() => {}} />);
    
    expect(screen.getByText('Subscribe to Enterprise Plan')).toBeInTheDocument();
    expect(screen.getByText('Custom')).toBeInTheDocument();
    expect(screen.getByText('Contact Sales')).toBeInTheDocument();
  });
});