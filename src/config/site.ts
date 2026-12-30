/**
 * Contact details for the closing scene. Nothing here is invented: while a field is
 * empty, everything that depends on it (email button, copy button) is left out of the
 * page. Fill it in and they appear. Without an email, the letter in the character's
 * hand opens the first social link.
 */
export const SITE: { email: string; socials: { label: string; handle: string; href: string }[] } = {
  email: 'devkaustav1@gmail.com',
  socials: [
    { label: 'LinkedIn', handle: 'kaustav-dev', href: 'https://www.linkedin.com/in/kaustav-dev-429123248' },
    { label: 'Dribbble', handle: 'devkaustav1', href: 'https://dribbble.com/devkaustav1' },
    { label: 'Instagram', handle: '@dev.kaustav', href: 'https://www.instagram.com/dev.kaustav' }
  ]
};
