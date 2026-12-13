import type { Dict } from '../../types';

export const contactForm: Dict['contactForm'] = {
  formLabel: 'Contact form',
  intro: 'All questions are required. We reply as soon as possible.',
  fields: {
    name: { label: 'Full name', placeholder: 'Your first and last name' },
    email: {
      label: 'Email address',
      hint: 'This is the address we will reply to.',
      placeholder: 'name@example.com',
    },
    subject: { label: 'Subject', placeholder: 'What would you like to talk about?' },
    message: { label: 'Your message', placeholder: 'Write your message here' },
  },
  fieldLabels: {
    name: 'Full name',
    email: 'Email address',
    subject: 'Subject',
    message: 'Message',
    turnstileToken: 'Security check',
  },
  submit: 'Send message',
  sending: 'Sending…',
  success: {
    title: 'Message sent',
    text: 'Thank you! We have received your message and will reply as soon as possible.',
    again: 'Send another message',
  },
  errors: {
    validation: 'Some information was not accepted. Please check the highlighted fields.',
    turnstile: 'The security check failed. Please do it again, then send your message again.',
    rateLimited: 'Too many messages in a short time. Please wait a few minutes, then try again.',
    network: 'Could not connect. Check your Internet connection, then try again. Your message is kept.',
    unknown: 'Something went wrong on our side. Your message is kept: please try again in a moment.',
  },
};
