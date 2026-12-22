// sessionStorage = the code is forgotten when the tab is closed (refreshing the tab keeps it).
localStorage.removeItem('accessCode'); // clear codes saved by the older version
export const setCode = (c) => sessionStorage.setItem('accessCode', c);
export const authHeader = () => ({ 'x-access-code': sessionStorage.getItem('accessCode') || '' });
