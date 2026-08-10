import type { User } from '../types';
export const auth = {
  get: () => {
    const s = localStorage.getItem('erp_user');
    return s ? (JSON.parse(s) as User) : null;
  },
  set: (token: string, user: User) => {
    localStorage.setItem('erp_token', token);
    localStorage.setItem('erp_user', JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
  },
};
