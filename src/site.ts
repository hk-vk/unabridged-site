// The deploy workflow can point this at a fork.
export const repo = import.meta.env.PUBLIC_REPO_URL || 'https://github.com/hk-vk/unabridged';
export const coffee = 'https://buymeacoffee.com/hkvk';
export const sponsor = 'https://github.com/sponsors/hk-vk';
export const asset = (path: string) => `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}${path}`;
