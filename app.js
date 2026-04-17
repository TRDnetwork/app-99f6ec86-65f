import { setupRealtime, teardownRealtime } from './realtime.js';

// Initialize Supabase client
const supabase = window.__SUPABASE_URL__ && window.__SUPABASE_ANON_KEY__
  ? window.supabase.createClient(window.__SUPABASE_URL__, window.__SUPABASE_ANON_KEY__)
  : null;

// DOM Elements
const loadingEl = document.getElementById('loading');
const appEl = document.getElementById('app');
const mainEl = document.getElementById('main-content');

// Ensure credentials are injected
if (!supabase) {
  mainEl.innerHTML = `
    <div class="container">
      <div class="error">Supabase credentials not injected. Please check configuration.</div>
    </div>
  `;
  loadingEl.style.display = 'none';
  appEl.style.display = 'block';
  appEl.classList.add('loaded');
  throw new Error('Missing Supabase credentials');
}

// Render Functions
function renderAuthGate() {
  mainEl.innerHTML = `
    <div class="container">
      <form id="auth-form">
        <h2>Welcome to SubHub</h2>
        <label for="email">Email</label>
        <input type="email" id="email" name="email" required />
        <label for="password">Password</label>
        <input type="password" id="password" name="password" required />
        <div id="auth-error" class="error" style="display:none;"></div>
        <button type="submit" class="btn btn-accent" id="auth-button">Sign In</button>
        <div style="text-align:center;margin-top:1rem;">
          <small style="color:var(--text-dim)">New? </small>
          <button type="button" id="toggle-mode" class="btn btn-outline">Sign Up</button>
        </div>
      </form>
    </div>
  `;

  const form = document.getElementById('auth-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const errorEl = document.getElementById('auth-error');
  const toggleBtn = document.getElementById('toggle-mode');
  const submitBtn = document.getElementById('auth-button');

  let isSignUp = false;

  toggleBtn.addEventListener('click', () => {
    isSignUp = !isSignUp;
    form.querySelector('h2').textContent = isSignUp ? 'Create Account' : 'Welcome to SubHub';
    toggleBtn.textContent = isSignUp ? 'Back to Sign In' : 'Sign Up';
    submitBtn.textContent = isSignUp ? 'Sign Up' : 'Sign In';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.style.display = 'none';
    submitBtn.disabled = true;
    submitBtn.textContent = isSignUp ? 'Creating...' : 'Signing In...';

    try {
      const email = emailInput.value;
      const password = passwordInput.value;

      let response;
      if (isSignUp) {
        response = await supabase.auth.signUp({ email, password });
      } else {
        response = await supabase.auth.signInWithPassword({ email, password });
      }

      if (response.error) throw response.error;

      // If sign-up, insert profile
      if (isSignUp && response.data.user) {
        const { error: profileError } = await supabase
          .from('app_9a66_profiles')
          .insert({
            user_id: response.data.user.id,
            email: email,
          });

        if (profileError && !profileError.message.includes('duplicate key')) {
          console.warn('Profile creation failed:', profileError);
        }
      }
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isSignUp ? 'Sign Up' : 'Sign In';
    }
  });
}

async function renderDashboard() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    renderAuthGate();
    return;
  }

  // Fetch subscription
  const { data: subscription, error } = await supabase
    .from('app_9a66_subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
    mainEl.innerHTML = `<div class="container"><div class="error">Failed to load subscription: ${error.message}</div></div>`;
    return;
  }

  const planFeatures = {
    free: ['Basic features', '1 Project', '100 Requests/month'],
    pro: ['All free features', 'Unlimited Projects', '10K Requests/month', 'Priority Support'],
    enterprise: ['All pro features', 'SLA Guarantee', 'Dedicated Account Manager', 'Custom Integrations']
  };

  const currentPlan = subscription ? subscription.plan_type : 'free';
  const status = subscription ? subscription.status : 'active';

  mainEl.innerHTML = `
    <div class="container">
      <header>
        <a href="#" class="logo">SubHub</a>
        <nav>
          <button id="sign-out">Sign Out</button>
        </nav>
      </header>

      <div class="dashboard">
        <h2>
          Billing Dashboard
          <span class="status-badge ${status}">${status}</span>
        </h2>

        <div class="plan-details">
          <h3>Your Plan: <strong>${currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}</strong></h3>
          <p>Manage your subscription and billing preferences.</p>
          
          <ul>
            ${planFeatures[currentPlan].map(f => `<li>${f}</li>`).join('')}
          </ul>

          <div class="actions">
            ${currentPlan === 'free' ? `
              <button class="btn btn-accent" data-plan="pro">Upgrade to Pro ($29/month)</button>
              <button class="btn btn-outline" data-plan="enterprise">Contact Sales (Enterprise)</button>
            ` : currentPlan === 'pro' ? `
              <button class="btn btn-outline" data-plan="pro">Manage Subscription</button>
              <button class="btn btn-outline" data-plan="enterprise">Upgrade to Enterprise</button>
              <button class="btn btn-danger" id="cancel-sub">Downgrade to Free</button>
            ` : `
              <button class="btn btn-outline" data-plan="enterprise">Manage Enterprise Plan</button>
              <button class="btn btn-danger" id="cancel-sub">Cancel Enterprise</button>
            `}
          </div>
        </div>

        <div class="pricing">
          <div class="pricing-card">
            <h3>Free</h3>
            <div class="price">$0<span>/month</span></div>
            <ul>
              <li>Basic features</li>
              <li>1 Project</li>
              <li>100 Requests/month</li>
            </ul>
            <button class="btn ${currentPlan === 'free' ? 'btn-outline' : 'btn-accent'}" data-plan="free" ${currentPlan === 'free' ? 'disabled' : ''}>
              ${currentPlan === 'free' ? 'Current Plan' : 'Switch to Free'}
            </button>
          </div>

          <div class="pricing-card popular">
            <h3>Pro</h3>
            <div class="price">$29<span>/month</span></div>
            <ul>
              <li>All free features</li>
              <li>Unlimited Projects</li>
              <li>10K Requests/month</li>
              <li>Priority Support</li>
            </ul>
            <button class="btn ${currentPlan === 'pro' ? 'btn-outline' : 'btn-accent'}" data-plan="pro" ${currentPlan === 'pro' ? 'disabled' : ''}>
              ${currentPlan === 'pro' ? 'Current Plan' : 'Upgrade to Pro'}
            </button>
          </div>

          <div class="pricing-card">
            <h3>Enterprise</h3>
            <div class="price">Custom<span>/month</span></div>
            <ul>
              <li>All pro features</li>
              <li>SLA Guarantee</li>
              <li>Dedicated Account Manager</li>
              <li>Custom Integrations</li>
            </ul>
            <button class="btn ${currentPlan === 'enterprise' ? 'btn-outline' : 'btn-accent'}" data-plan="enterprise" ${currentPlan === 'enterprise' ? 'disabled' : ''}>
              ${currentPlan === 'enterprise' ? 'Current Plan' : 'Contact Sales'}
            </button>
          </div>
        </div>
      </div>

      <footer>
        <p>Secure billing powered by Stripe. All transactions are encrypted.</p>
        <div class="badges">
          <span>🔒 SSL Secured</span>
          <span>💳 Powered by Stripe</span>
        </div>
      </footer>
    </div>
  `;

  // Setup event listeners
  document.getElementById('sign-out').addEventListener('click', async () => {
    await supabase.auth.signOut();
    teardownRealtime();
  });

  // Handle plan change buttons
  document.querySelectorAll('[data-plan]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const plan = btn.dataset.plan;
      if (plan === 'enterprise') {
        alert('Contact sales for enterprise plans: sales@subhub.com');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Processing...';

      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !data.session) throw new Error('No active session');

        const userId = data.session.user.id;

        // Create or update subscription via edge function
        const { data: checkout, error: funcError } = await supabase.functions.invoke('create-stripe-checkout', {
          body: { plan_type: plan, user_id: userId }
        });

        if (funcError) throw funcError;

        // Redirect to Stripe
        window.location.href = checkout.url;
      } catch (error) {
        alert('Error: ' + error.message);
        btn.disabled = false;
        btn.textContent = plan === 'pro' ? 'Upgrade to Pro' : 'Switch to Free';
      }
    });
  });

  // Handle cancel subscription
  const cancelBtn = document.getElementById('cancel-sub');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to downgrade to the Free plan?')) return;
      cancelBtn.disabled = true;
      cancelBtn.textContent = 'Canceling...';

      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        const { error } = await supabase.functions.invoke('cancel-stripe-subscription', {
          body: { user_id: currentUser.id }
        });

        if (error) throw error;

        alert('Successfully downgraded to Free plan.');
        location.reload();
      } catch (error) {
        alert('Failed to cancel: ' + error.message);
        cancelBtn.disabled = false;
        cancelBtn.textContent = 'Cancel Enterprise';
      }
    });
  }

  // Setup realtime updates
  setupRealtime(supabase, () => {
    console.log('Realtime update received, refreshing dashboard...');
    renderDashboard();
  });
}

// App Initialization
async function init() {
  try {
    let currentUser = null;
    try {
      const { data } = await supabase.auth.getSession();
      currentUser = data.session?.user || null;
    } catch (err) {
      console.warn('Auth session access blocked (likely sandbox):', err.message);
    }

    if (currentUser) {
      await renderDashboard();
    } else {
      renderAuthGate();
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        renderDashboard();
      } else if (event === 'SIGNED_OUT') {
        renderAuthGate();
      }
    });
  } catch (error) {
    console.error('Failed to initialize app:', error);
    mainEl.innerHTML = `<div class="container"><div class="error">App failed to load: ${error.message}</div></div>`;
  } finally {
    // Always hide loading and show app
    loadingEl.style.display = 'none';
    appEl.style.display = 'block';
    appEl.classList.add('loaded');
  }
}

// Start the app
init();