/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './src/**/*.{js,ts,jsx,tsx}',
    ],
    theme: {
        extend: {
            colors: {
                surface: {
                    50: '#f0f4ff',
                    100: '#e0e8ff',
                    200: '#c7d4fe',
                    300: '#a3b5fd',
                    400: '#7b8ff9',
                    500: '#5c6bf2',
                    600: '#4648e6',
                    700: '#3a38cb',
                    800: '#3130a4',
                    900: '#2d2f82',
                    950: '#1c1c4c',
                },
                accent: {
                    50: '#edfff8',
                    100: '#d5fff0',
                    200: '#adfee1',
                    300: '#70f9cb',
                    400: '#2cedb0',
                    500: '#08d699',
                    600: '#00b07d',
                    700: '#008d66',
                    800: '#066f53',
                    900: '#075b45',
                    950: '#003328',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
            animation: {
                'gradient-shift': 'gradient-shift 8s ease infinite',
                'fade-in': 'fade-in 0.5s ease-out',
                'slide-up': 'slide-up 0.5s ease-out',
                'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
                'float': 'float 6s ease-in-out infinite',
            },
            keyframes: {
                'gradient-shift': {
                    '0%, 100%': { backgroundPosition: '0% 50%' },
                    '50%': { backgroundPosition: '100% 50%' },
                },
                'fade-in': {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                'slide-up': {
                    '0%': { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'pulse-glow': {
                    '0%, 100%': { boxShadow: '0 0 20px rgba(92, 107, 242, 0.3)' },
                    '50%': { boxShadow: '0 0 40px rgba(92, 107, 242, 0.6)' },
                },
                'float': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                },
            },
            backgroundSize: {
                '300': '300% 300%',
            },
        },
    },
    plugins: [],
};
