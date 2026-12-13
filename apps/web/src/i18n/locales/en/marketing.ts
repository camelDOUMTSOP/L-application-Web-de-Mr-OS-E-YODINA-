import type { Dict } from '../../types';

export const marketing: Dict['marketing'] = {
  confirm: {
    title: 'Confirming your subscription',
    loading: 'Confirming…',
    success: 'Thank you! Your subscription to YODINA news is confirmed. You can unsubscribe at any time.',
  },
  unsubscribe: {
    title: 'Unsubscribing from news',
    loading: 'Unsubscribing…',
    success: 'Done: you will no longer receive YODINA news or offers by email. Your community registration is not affected.',
  },
  errors: {
    invalid: 'This link is not valid or has expired. Make sure you copied the full link from the email.',
    network: 'Could not connect. Check your Internet connection, then try again.',
    unknown: 'Something went wrong on our side. Please try again in a moment.',
    retry: 'Try again',
  },
  home: 'Back to home',
};
