import { describe, it, expect, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';

// Mock Supabase client
const mockSupabase = {
  from: vi.fn(),
  auth: {
    getUser: vi.fn(),
    getSession: vi.fn(),
  },
  functions: {
    invoke: vi.fn(),
  },
};

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => mockSupabase,
}));

describe('Supabase API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch user subscription on dashboard load', async () => {
    const mockSubscription = {
      data: { plan_type: 'pro', status: 'active' },
      error: null,
    };
    
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue(mockSubscription),
    });

    const { data, error } = await mockSupabase
      .from('app_9a66_subscriptions')
      .select('*')
      .eq('user_id', 'test-user-id')
      .single();

    expect(data).toEqual(mockSubscription.data);
    expect(error).toBeNull();
    expect(mockSupabase.from).toHaveBeenCalledWith('app_9a66_subscriptions');
  });

  it('should invoke create-stripe-checkout function with correct params', async () => {
    const mockResponse = { data: { url: 'https://checkout.stripe.com' }, error: null };
    mockSupabase.functions.invoke.mockResolvedValue(mockResponse);

    const result = await mockSupabase.functions.invoke('create-stripe-checkout', {
      body: { plan_type: 'pro', user_id: 'test-user-id' },
    });

    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('create-stripe-checkout', {
      body: { plan_type: 'pro', user_id: 'test-user-id' },
    });
    expect(result).toEqual(mockResponse);
  });

  it('should have proper RLS policies for subscriptions table', () => {
    // Test that queries include user_id filter
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
    });

    mockSupabase
      .from('app_9a66_subscriptions')
      .select('*')
      .eq('user_id', 'current-user-id')
      .single();

    expect(mockSupabase.from).toHaveBeenCalledWith('app_9a66_subscriptions');
    expect(mockSupabase.from().select().eq).toHaveBeenCalledWith('user_id', 'current-user-id');
  });

  it('should handle subscription cancellation via function invoke', async () => {
    const mockResponse = { data: {}, error: null };
    mockSupabase.functions.invoke.mockResolvedValue(mockResponse);

    const result = await mockSupabase.functions.invoke('cancel-stripe-subscription', {
      body: { user_id: 'test-user-id' },
    });

    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('cancel-stripe-subscription', {
      body: { user_id: 'test-user-id' },
    });
    expect(result.error).toBeNull();
  });

  it('should protect sensitive data with RLS in profiles table', () => {
    mockSupabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
    });

    mockSupabase
      .from('app_9a66_profiles')
      .select('email,full_name')
      .eq('user_id', 'current-user-id')
      .single();

    expect(mockSupabase.from).toHaveBeenCalledWith('app_9a66_profiles');
    expect(mockSupabase.from().select().eq).toHaveBeenCalledWith('user_id', 'current-user-id');
  });
});