// sessionStorage: the login is forgotten when the tab is closed.
export const getToken = () => sessionStorage.getItem('token') || '';
export const getUser = () => { try { return JSON.parse(sessionStorage.getItem('user')); } catch { return null; } };
export const setSession = (token, user) => { sessionStorage.setItem('token', token); sessionStorage.setItem('user', JSON.stringify(user)); };
export const clearSession = () => { sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); };
export const authHeader = () => ({ Authorization: `Bearer ${getToken()}` });
