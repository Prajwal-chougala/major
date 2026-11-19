import axios from 'axios';

const getBaseURL = () => {
    // 1. If running in a browser on a live production domain (e.g. vercel.app or custom domain)
    if (typeof window !== 'undefined') {
        const isLocalhost =
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';

        if (!isLocalhost) {
            // If VITE_API_URL is provided AND does not point to localhost, use it;
            // otherwise use the live production Render backend:
            if (
                import.meta.env.VITE_API_URL &&
                !import.meta.env.VITE_API_URL.includes('localhost') &&
                !import.meta.env.VITE_API_URL.includes('127.0.0.1')
            ) {
                return import.meta.env.VITE_API_URL;
            }
            return 'https://major-mobh.onrender.com';
        }
    }

    // 2. Running locally: use configured VITE_API_URL or local backend fallback
    return import.meta.env.VITE_API_URL || 'http://localhost:5000';
};

const API = axios.create({
    baseURL: getBaseURL()
});

API.interceptors.request.use((req) => {
    const token = localStorage.getItem('token');
    if (token) {
        req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
});

export default API;
