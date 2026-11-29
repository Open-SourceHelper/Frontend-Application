export const environment = {
  publicDemo: true,
  production: true,
  // Legacy prototype endpoints only. IAM and BC02–BC05 use kinemo-runtime.json and the authenticated Spring adapters.
  platformProviderApiBaseUrl: 'https://frontend-application-1oa7.onrender.com',

  // BC02 - Child Profile & Care Network Management
  platformProviderChildEndpointPath: '/children',
  platformProviderClinicalProfileEndpointPath: '/clinicalProfiles',
  platformProviderCaregiverAuthorizationEndpointPath: '/caregiver-authorization',

  // BC04 - Routine & Activity Management
  platformProviderRoutinesEndpointPath: '/routines',
  platformProviderRoutineActivitiesEndpointPath: '/routine-activities',
  platformProviderVisualSupportsEndpointPath: '/visual-supports',

  // BC08 - Subscription & Payment Management
  platformProviderSubscriptionPlansEndpointPath: '/subscription-plans',
  platformProviderSubscriptionsEndpointPath: '/subscriptions',
  platformProviderPaymentsEndpointPath: '/payments',
  platformProviderCancellationRequestsEndpointPath: '/cancellation-requests',

  platformProviderSignInEndpointPath: '/authentication/sign-in',
  platformProviderSignUpEndpointPath: '/authentication/sign-up',
  logoProviderApiBaseUrl: 'https://img.logo.dev.com/',
};
