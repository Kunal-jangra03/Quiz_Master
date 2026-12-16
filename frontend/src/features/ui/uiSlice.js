import { createSlice } from '@reduxjs/toolkit';

let nextToastId = 1;

// Determine initial theme
const getInitialTheme = () => {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    return savedTheme;
  }
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
};

const initialTheme = getInitialTheme();
if (typeof document !== 'undefined') {
  if (initialTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    toasts: [],
    theme: initialTheme,
  },
  reducers: {
    addToast: {
      reducer: (state, action) => {
        state.toasts.push(action.payload);
      },
      prepare: ({ type = 'info', message, duration = 4000 }) => ({
        payload: {
          id: nextToastId++,
          type,
          message,
          duration,
        },
      }),
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    toggleTheme: (state) => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = nextTheme;
      localStorage.setItem('theme', nextTheme);
      if (typeof document !== 'undefined') {
        if (nextTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    },
    setTheme: (state, action) => {
      const newTheme = action.payload;
      state.theme = newTheme;
      localStorage.setItem('theme', newTheme);
      if (typeof document !== 'undefined') {
        if (newTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    },
  },
});

export const { addToast, removeToast, toggleTheme, setTheme } = uiSlice.actions;

// Helper to easily dispatch toast
export const showToast = (type, message, duration) => (dispatch) => {
  const action = dispatch(addToast({ type, message, duration }));
  const id = action.payload.id;
  setTimeout(() => {
    dispatch(removeToast(id));
  }, duration || 4000);
};

export default uiSlice.reducer;
