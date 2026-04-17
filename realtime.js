let channels = [];

export function setupRealtime(supabase, onChange) {
  // Clean up any existing channels
  teardownRealtime();

  // Subscribe to profiles
  const profileChannel = supabase
    .channel('app_9a66_profiles_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_9a66_profiles'
      },
      (payload) => {
        console.log('Profile change:', payload);
        onChange(payload);
      }
    )
    .subscribe();

  // Subscribe to subscriptions
  const subscriptionChannel = supabase
    .channel('app_9a66_subscriptions_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_9a66_subscriptions'
      },
      (payload) => {
        console.log('Subscription change:', payload);
        onChange(payload);
      }
    )
    .subscribe();

  channels.push(profileChannel, subscriptionChannel);
}

export function teardownRealtime() {
  channels.forEach(channel => {
    channel.unsubscribe();
  });
  channels = [];
}