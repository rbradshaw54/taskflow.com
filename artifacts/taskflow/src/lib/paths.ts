export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Full browser path of the public home page, for Clerk. */
export const homeUrl = basePath || '/';
